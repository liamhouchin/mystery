import { z } from "zod";
import { attemptMystery, addUsage, zeroUsage, type AttemptResult, type PreviousAttempt } from "@/lib/engine/generate";
import { MOODS, pickMurderer, type GenerationInput } from "@/lib/engine/input";
import { roomsForSetting } from "@/lib/engine/rooms";
import { PRESETS, presetById, presetRooms } from "@/lib/engine/settings";
import type { Room } from "@/lib/engine/input";
import { hashToken, newCode, newId, newToken, normaliseCode } from "./tokens";
import type { Game, GamePatch, Generation, Guest, Store } from "./types";
import { approversFor, buildView, generationRunning, MAX_ATTEMPTS_PER_RUN, MAX_RUNS, type View } from "./view";

/**
 * The rules of an evening. Every function here is called by one API route,
 * returns either a result or an error code, and never trusts the phone for
 * anything but its token and what it asked for.
 */

export type Deps = {
  store: Store;
  now?: () => Date;
  /** One model call. Replaced in tests. */
  attempt?: (input: GenerationInput, previous: PreviousAttempt) => Promise<AttemptResult>;
  pickMurderer?: (guests: string[], detective: string) => string;
  /** Rooms for a setting the host described. Replaced in tests. */
  rooms?: (description: string, count: number) => Promise<{ rooms: Room[] }>;
  limits?: { perCreatorPerDay: number; perDay: number };
  log?: (message: string) => void;
  /**
   * Runs slow work after the response is sent. Without it, the work runs
   * before the response (tests, scripts).
   */
  defer?: (task: Promise<unknown>) => void;
};

export type ErrorCode =
  | "not_found"
  | "bad_request"
  | "name_taken"
  | "full"
  | "started"
  | "not_yours"
  | "not_ready"
  | "busy"
  | "out_of_tries"
  | "sealed"
  | "rate_limited"
  | "unauthorised";

/** What a phone shows for each error. In the voice of the house. */
export const ERROR_COPY: Record<ErrorCode, string> = {
  not_found: "There is no gathering with that code.",
  bad_request: "Something in that was not quite right. Try again.",
  name_taken: "That name is already at the table.",
  full: "The table is full. Eight guests at most.",
  started: "The evening has already begun.",
  not_yours: "That is not yours to do.",
  not_ready: "A gathering needs four to eight guests and a detective.",
  busy: "The story is still being written.",
  out_of_tries: "The story would not come together tonight.",
  sealed: "Your answer is already sealed.",
  rate_limited: "Too many gatherings today. Try again tomorrow.",
  unauthorised: "We do not know you at this table yet.",
};

export type Result<T> = { ok: true; value: T } | { ok: false; error: ErrorCode };
const ok = <T>(value: T): Result<T> => ({ ok: true, value });
const err = <T>(error: ErrorCode): Result<T> => ({ ok: false, error });

const nowOf = (d: Deps) => (d.now ? d.now() : new Date());
const GAME_TTL_DAYS = 7;
const DEFAULT_LIMITS = { perCreatorPerDay: 5, perDay: Number(process.env.MAX_GAMES_PER_DAY ?? 50) };

const Name = z.string().trim().min(1).max(24);

export const CreateGameBody = z.object({
  hostName: Name,
  victimName: z.string().trim().min(1).max(60),
  victimTie: z.string().trim().min(3).max(200),
  mood: z.enum(MOODS),
  roomCount: z.number().int().min(3).max(5),
  minutesPerRoom: z.union([z.literal(8), z.literal(10), z.literal(15)]),
  settingId: z.string().default("manor"),
  customSetting: z.string().trim().max(300).optional(),
});

// ---------------------------------------------------------------------------
// Reading

type Loaded = { game: Game; guests: Guest[]; viewer: Guest | null; pending: Guest | null };

async function load(d: Deps, code: string, token: string | null): Promise<Result<Loaded>> {
  const game = await d.store.gameByCode(normaliseCode(code));
  if (!game) return err("not_found");
  const guests = await d.store.guests(game.id);
  const h = token ? hashToken(token) : null;
  return ok({
    game,
    guests,
    viewer: (h && guests.find((g) => g.tokenHash === h)) || null,
    pending: (h && guests.find((g) => g.rejoinTokenHash === h)) || null,
  });
}

/** Moves the game to its next version so every phone refreshes. */
async function touch(d: Deps, game: Game): Promise<void> {
  let g: Game | null = game;
  for (let i = 0; i < 5 && g; i++) {
    if (await d.store.updateGame(g.id, g.version, {})) return;
    g = await d.store.gameByCode(g.code);
  }
}

export async function view(d: Deps, code: string, token: string | null): Promise<Result<View>> {
  const l = await load(d, code, token);
  if (!l.ok) return l;
  const { game, guests, viewer, pending } = l.value;
  const votes = game.stage === "voting" || game.stage === "reveal" ? await d.store.votes(game.id) : [];
  return ok(buildView(game, guests, votes, viewer, pending, nowOf(d)));
}

// ---------------------------------------------------------------------------
// Setting up

export async function createGame(
  d: Deps,
  body: unknown,
  creatorKey: string,
): Promise<Result<{ code: string; token: string }>> {
  const parsed = CreateGameBody.safeParse(body);
  if (!parsed.success) return err("bad_request");
  const b = parsed.data;
  const now = nowOf(d);
  const limits = d.limits ?? DEFAULT_LIMITS;

  const dayAgo = new Date(now.getTime() - 86_400_000).toISOString();
  if ((await d.store.countGamesSince(dayAgo, creatorKey)) >= limits.perCreatorPerDay) return err("rate_limited");
  if ((await d.store.countGamesSince(dayAgo)) >= limits.perDay) return err("rate_limited");
  await d.store.deleteGamesBefore(new Date(now.getTime() - GAME_TTL_DAYS * 86_400_000).toISOString());

  let setting: Game["config"]["setting"];
  let rooms: Room[];
  if (b.settingId === "custom") {
    const description = b.customSetting?.trim() ?? "";
    if (description.length < 3) return err("bad_request");
    setting = { id: "custom", name: description.slice(0, 60), description };
    rooms = (await (d.rooms ?? roomsForSetting)(description, b.roomCount)).rooms;
  } else {
    const p = presetById(b.settingId);
    if (!p) return err("bad_request");
    setting = { id: p.id, name: p.name, description: p.description };
    rooms = presetRooms(p.id, b.roomCount);
  }

  const token = newToken();
  const hostId = newId();
  const game: Game = {
    id: newId(),
    code: newCode(),
    stage: "lobby",
    roomIndex: 0,
    config: {
      victim: { name: b.victimName, tie: b.victimTie },
      mood: b.mood,
      setting,
      rooms,
      minutesPerRoom: b.minutesPerRoom,
    },
    mystery: null,
    gen: { run: 0, attempt: 0, startedAt: null, previous: null, failed: false, usage: zeroUsage(), log: [] },
    hostGuestId: hostId,
    detectiveGuestId: null,
    murdererGuestId: null,
    roomStartedAt: null,
    version: 0,
    creatorKey,
    createdAt: now.toISOString(),
  };

  for (let i = 0; ; i++) {
    try {
      await d.store.insertGame(game);
      break;
    } catch (e) {
      if (i >= 4) throw e;
      game.code = newCode(); // a code clash; try another
    }
  }
  await d.store.insertGuest({
    id: hostId, gameId: game.id, name: b.hostName, tokenHash: hashToken(token),
    joinedAt: now.toISOString(), rejoinTokenHash: null, rejoinRequestedAt: null,
  });
  return ok({ code: game.code, token });
}

export async function join(d: Deps, code: string, rawName: unknown): Promise<Result<{ token: string }>> {
  const name = Name.safeParse(rawName);
  if (!name.success) return err("bad_request");
  const l = await load(d, code, null);
  if (!l.ok) return l;
  const { game, guests } = l.value;
  if (game.stage !== "lobby") return err("started");
  if (guests.length >= 8) return err("full");

  const token = newToken();
  const id = newId();
  const inserted = await d.store.insertGuest({
    id, gameId: game.id, name: name.data, tokenHash: hashToken(token),
    joinedAt: nowOf(d).toISOString(), rejoinTokenHash: null, rejoinRequestedAt: null,
  });
  if (inserted === "duplicate") return err("name_taken");

  // Two guests joining at the same moment can both pass the count above.
  const after = await d.store.guests(game.id);
  if (after.length > 8 && after.findIndex((g) => g.id === id) >= 8) {
    await d.store.deleteGuest(id);
    return err("full");
  }
  await touch(d, game);
  return ok({ token });
}

export async function setDetective(d: Deps, code: string, token: string | null, guestId: unknown): Promise<Result<View>> {
  const l = await load(d, code, token);
  if (!l.ok) return l;
  const { game, guests, viewer } = l.value;
  if (!viewer) return err("unauthorised");
  if (viewer.id !== game.hostGuestId) return err("not_yours");
  if (game.stage !== "lobby") return err("started");
  if (typeof guestId !== "string" || !guests.some((g) => g.id === guestId)) return err("bad_request");
  await d.store.updateGame(game.id, game.version, { detectiveGuestId: guestId });
  return view(d, code, token);
}

// ---------------------------------------------------------------------------
// Writing the mystery, one model call per attempt, in the background

/**
 * In the lobby, the host starts a run. While generating, any guest's phone may
 * call this to start the next attempt when none is running, so the evening
 * does not stall if the host's phone sleeps. Only one attempt runs at a time.
 *
 * The call returns as soon as the attempt is claimed; the model call itself
 * runs after the response (d.defer) and reports back through the game row
 * and the generation status row. Phones see progress by polling the view.
 */
export async function generate(d: Deps, code: string, token: string | null): Promise<Result<View>> {
  const l = await load(d, code, token);
  if (!l.ok) return l;
  const { game, guests, viewer } = l.value;
  if (!viewer) return err("unauthorised");
  const now = nowOf(d);

  let claimed: Game | null = null;
  if (game.stage === "lobby") {
    if (viewer.id !== game.hostGuestId) return err("not_yours");
    const detective = guests.find((g) => g.id === game.detectiveGuestId);
    if (guests.length < 4 || guests.length > 8 || !detective) return err("not_ready");
    if (game.gen.run >= MAX_RUNS) return err("out_of_tries");
    const names = guests.map((g) => g.name);
    const murdererName = (d.pickMurderer ?? pickMurderer)(names, detective.name);
    const murderer = guests.find((g) => g.name === murdererName)!;
    claimed = await d.store.updateGame(game.id, game.version, {
      stage: "generating",
      murdererGuestId: murderer.id,
      gen: { ...game.gen, run: game.gen.run + 1, attempt: 1, startedAt: now.toISOString(), previous: null, failed: false },
    });
  } else if (game.stage === "generating") {
    if (generationRunning(game, now)) return err("busy");
    claimed = await d.store.updateGame(game.id, game.version, {
      gen: { ...game.gen, attempt: game.gen.attempt + 1, startedAt: now.toISOString() },
    });
  } else {
    return err("started");
  }
  if (!claimed) return err("busy"); // another phone got there first

  // The status row is a record, not what phones read; a failed write must not
  // strand a claimed attempt.
  await saveStatus(d, claimed, { status: "running", lastError: null, finishedAt: null }).catch((e) =>
    d.log?.(`[${claimed.code}] status row not saved: ${messageOf(e)}`),
  );
  const work = runAttempt(d, claimed, guests);
  if (d.defer) d.defer(work);
  else await work;
  return view(d, code, token);
}

/** One model call for a claimed attempt, then records the outcome. Never throws. */
async function runAttempt(d: Deps, claimed: Game, guests: Guest[]): Promise<void> {
  const tag = `[${claimed.code}] attempt ${claimed.gen.attempt}`;
  try {
    let result: AttemptResult | null = null;
    try {
      result = await (d.attempt ?? ((i, p) => attemptMystery(i, p)))(generationInput(claimed, guests), claimed.gen.previous);
    } catch (e) {
      d.log?.(`${tag} threw: ${messageOf(e)}`);
    }
    if (result && !result.mystery) d.log?.(`${tag} failed: ${result.failures.join(" | ")}`);

    const { status, lastError, patch } = attemptOutcome(claimed, result);
    // A stale attempt finishing late fails the version check and is ignored.
    const saved = await d.store.updateGame(claimed.id, claimed.version, patch);
    if (!saved) return;
    const finishedAt = status === "running" ? null : nowOf(d).toISOString();
    await saveStatus(d, saved, { status, lastError, finishedAt });
  } catch (e) {
    // Nothing is waiting on this promise, so log rather than throw. The game
    // row still has startedAt set; a phone takes over once it goes stale.
    d.log?.(`${tag} could not be recorded: ${messageOf(e)}`);
  }
}

/**
 * What one attempt's result does to the game: passed moves to briefs, a
 * failure with attempts left keeps generating, the last failure returns to
 * the lobby. A null result means the call threw.
 */
function attemptOutcome(
  claimed: Game,
  result: AttemptResult | null,
): { status: Generation["status"]; lastError: string | null; patch: GamePatch } {
  let summary = "error";
  if (result) summary = result.mystery ? "passed" : result.failures.join(" | ");
  const gen = {
    ...claimed.gen,
    startedAt: null,
    usage: result ? addUsage(claimed.gen.usage, result.usage) : claimed.gen.usage,
    log: [...claimed.gen.log, `run ${claimed.gen.run} attempt ${claimed.gen.attempt}: ${summary}`].slice(-30),
  };

  if (result?.mystery) {
    return {
      status: "passed",
      lastError: null,
      patch: { stage: "briefs", mystery: result.mystery, roomIndex: 0, gen: { ...gen, previous: null } },
    };
  }
  const lastError = result ? "checks failed" : "error";
  if (claimed.gen.attempt < MAX_ATTEMPTS_PER_RUN) {
    return { status: "running", lastError, patch: { gen: { ...gen, previous: result?.next ?? null } } };
  }
  return {
    status: "failed",
    lastError,
    patch: { stage: "lobby", murdererGuestId: null, gen: { ...gen, previous: null, failed: true } },
  };
}

const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Writes the status row for the game's current run from its gen state. */
async function saveStatus(
  d: Deps,
  game: Game,
  s: Pick<Generation, "status" | "lastError" | "finishedAt">,
): Promise<void> {
  const now = nowOf(d).toISOString();
  const existing = await d.store.generation(game.id, game.gen.run);
  await d.store.saveGeneration({
    gameId: game.id,
    run: game.gen.run,
    attempts: game.gen.attempt,
    usage: game.gen.usage,
    startedAt: existing?.startedAt ?? now,
    updatedAt: now,
    ...s,
  });
}

function generationInput(game: Game, guests: Guest[]): GenerationInput {
  const nameOf = (id: string | null) => guests.find((g) => g.id === id)?.name ?? "";
  return {
    victim: game.config.victim,
    mood: game.config.mood,
    // Games made before settings existed hold the string "manor".
    setting: typeof game.config.setting === "string"
      ? { name: PRESETS[0]!.name, description: PRESETS[0]!.description }
      : { name: game.config.setting.name, description: game.config.setting.description },
    rooms: game.config.rooms,
    minutesPerRoom: game.config.minutesPerRoom,
    guests: guests.map((g) => g.name),
    detective: nameOf(game.detectiveGuestId),
    murderer: nameOf(game.murdererGuestId),
  };
}

// ---------------------------------------------------------------------------
// Playing

/**
 * Moves the evening on one step. The phone says which stage and room it is
 * moving on from; if the evening has already moved past that (a double tap, a
 * retry, two phones at once), this does nothing, so a room can never be
 * skipped. Votes, joins and rejoins in between do not get in the way.
 */
export async function advance(d: Deps, code: string, token: string | null, from: unknown): Promise<Result<View>> {
  const l = await load(d, code, token);
  if (!l.ok) return l;
  const { game, viewer } = l.value;
  if (!viewer) return err("unauthorised");
  const isHost = viewer.id === game.hostGuestId;
  const isDetective = viewer.id === game.detectiveGuestId;
  if (!isHost && !isDetective) return err("not_yours");
  const f = from as { stage?: unknown; roomIndex?: unknown } | null;
  if (!f || typeof f !== "object" || typeof f.stage !== "string" || typeof f.roomIndex !== "number") return err("bad_request");
  if (f.stage !== game.stage || (game.stage === "room" && f.roomIndex !== game.roomIndex)) return view(d, code, token);

  const now = nowOf(d).toISOString();
  const lastRoom = game.config.rooms.length - 1;
  let patch: Parameters<Store["updateGame"]>[2];
  switch (game.stage) {
    case "briefs":
      patch = { stage: "room", roomIndex: 0, roomStartedAt: now };
      break;
    case "room":
      patch = game.roomIndex < lastRoom
        ? { roomIndex: game.roomIndex + 1, roomStartedAt: now }
        : { stage: "voting", roomStartedAt: null };
      break;
    case "voting": {
      // The detective reads the truth once they have sealed their own answer.
      // The host can always move on, in case the detective's phone has died.
      const votes = await d.store.votes(game.id);
      if (!isHost && !votes.some((v) => v.guestId === viewer.id)) return err("not_ready");
      patch = { stage: "reveal" };
      break;
    }
    default:
      return err("not_ready");
  }
  // If another change lands between reading and writing, read again and retry
  // once the stage still matches.
  if (!(await d.store.updateGame(game.id, game.version, patch))) {
    const fresh = await d.store.gameByCode(game.code);
    if (fresh && fresh.stage === game.stage && fresh.roomIndex === game.roomIndex) {
      await d.store.updateGame(fresh.id, fresh.version, patch);
    }
  }
  return view(d, code, token);
}

export async function vote(d: Deps, code: string, token: string | null, suspectId: unknown): Promise<Result<View>> {
  const l = await load(d, code, token);
  if (!l.ok) return l;
  const { game, guests, viewer } = l.value;
  if (!viewer) return err("unauthorised");
  if (game.stage !== "voting") return err("not_ready");
  const valid = guests.some((g) => g.id === suspectId && g.id !== viewer.id && g.id !== game.detectiveGuestId);
  if (typeof suspectId !== "string" || !valid) return err("bad_request");
  const r = await d.store.insertVote({ gameId: game.id, guestId: viewer.id, suspectGuestId: suspectId, createdAt: nowOf(d).toISOString() });
  if (r === "duplicate") return err("sealed");
  await touch(d, game);
  return view(d, code, token);
}

// ---------------------------------------------------------------------------
// Coming back in

/**
 * A guest without a working token asks to come back in as themselves. They
 * get a pending token that does nothing until the host or detective approves,
 * so nobody can read another guest's secret by tapping their name.
 */
export async function requestRejoin(d: Deps, code: string, guestId: unknown): Promise<Result<{ token: string }>> {
  const l = await load(d, code, null);
  if (!l.ok) return l;
  const { game, guests } = l.value;
  const g = guests.find((x) => x.id === guestId);
  if (!g) return err("bad_request");
  const token = newToken();
  await d.store.updateGuest(g.id, { rejoinTokenHash: hashToken(token), rejoinRequestedAt: nowOf(d).toISOString() });
  await touch(d, game);
  return ok({ token });
}

export async function answerRejoin(
  d: Deps,
  code: string,
  token: string | null,
  guestId: unknown,
  approve: unknown,
): Promise<Result<View>> {
  const l = await load(d, code, token);
  if (!l.ok) return l;
  const { game, guests, viewer } = l.value;
  if (!viewer) return err("unauthorised");
  const g = guests.find((x) => x.id === guestId);
  if (!g || !g.rejoinTokenHash || typeof approve !== "boolean") return err("bad_request");
  if (!approversFor(game, guests, g.id).includes(viewer.id)) return err("not_yours");
  await d.store.updateGuest(
    g.id,
    approve
      ? { tokenHash: g.rejoinTokenHash, rejoinTokenHash: null, rejoinRequestedAt: null }
      : { rejoinTokenHash: null, rejoinRequestedAt: null },
  );
  await touch(d, game);
  return view(d, code, token);
}
