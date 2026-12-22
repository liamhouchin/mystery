import { HostingDenied, dailyLimit } from "./hosting";
import { storyById, castStory } from "./stories";
import { portraitCount } from "@/lib/appearance";
import { z } from "zod";
import { attemptMystery, addUsage, zeroUsage, type AttemptResult, type PreviousAttempt } from "@/lib/engine/generate";
import { DIFFICULTIES, MOODS, sharesVictimName, pickMurderer, type GenerationInput } from "@/lib/engine/input";
import { PRESETS, presetById, presetRooms } from "@/lib/engine/settings";
import { hashToken, newCode, newId, newToken, normaliseCode } from "./tokens";
import type { Game, Guest, Rejoin, Store } from "./types";
import { tvView, isAnswerShown, approversFor, buildView, generationRunning, MAX_ATTEMPTS_PER_RUN, MAX_RUNS, type View } from "./view";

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
  limits?: { perCreatorPerDay: number; perDay: number };
  log?: (message: string) => void;
};

export type ErrorCode =
  | "paused" | "pass_required" | "sign_in"
  | "not_found"
  | "bad_request"
  | "answered"
  | "too_many_requests"
  | "victim_name"
  | "name_taken"
  | "full"
  | "started"
  | "not_yours"
  | "not_ready"
  | "busy"
  | "out_of_tries"
  | "votes_missing"
  | "voting_closed"
  | "sealed"
  | "rate_limited"
  | "weekly_limit"
  | "unauthorised"
  | "cancelled"
  | "rsvp_taken"
  | "no_list"
  | "someone_out"
  | "invite_only";

/** What a phone shows for each error. In the voice of the house. */
export const ERROR_COPY: Record<ErrorCode, string> = {
  paused: "Written stories are paused. Choose a ready-made game.",
  pass_required: "That case needs a pass. Unlock every case for $10 a week.",
  weekly_limit: "Your pass includes one written story a week. Try a ready-made case.",
  sign_in: "Sign in to host. Guests can still join without an account.",
  not_found: "There is no gathering with that code.",
  bad_request: "Something in that was not quite right. Try again.",
  answered: "This request was already answered or expired.",
  too_many_requests: "Three requests are waiting. Try again in a few minutes.",
  victim_name: "Choose a different name from the victim’s first name.",
  name_taken: "That name is already at the table.",
  full: "The table is full. Eight guests at most.",
  started: "The evening has already begun.",
  not_yours: "That is not yours to do.",
  not_ready: "A gathering needs four to eight guests and a detective.",
  busy: "The game changed. Try again.",
  out_of_tries: "The story would not come together tonight.",
  votes_missing: "Some people haven’t voted yet.",
  voting_closed: "Voting isn’t open.",
  sealed: "Your answer is already sealed.",
  rate_limited: "Too many gatherings today. Try again tomorrow.",
  unauthorised: "We do not know you at this table yet.",
  cancelled: "The host called this party off.",
  rsvp_taken: "Someone with that name already replied. Try a nickname.",
  no_list: "Make your guest list first.",
  someone_out: "Someone on your list can’t come. Give their card to someone else first.",
  invite_only: "This party has a guest list. Open the link your host sent you.",
};

export type Result<T> = { ok: true; value: T } | { ok: false; error: ErrorCode };
const ok = <T>(value: T): Result<T> => ({ ok: true, value });
const err = <T>(error: ErrorCode): Result<T> => ({ ok: false, error });

const nowOf = (d: Deps) => (d.now ? d.now() : new Date());
const GAME_TTL_DAYS = 7;
const DEFAULT_LIMITS = { perCreatorPerDay: 5, perDay: dailyLimit };

const Name = z.string().trim().min(1).max(24);

export const CreateGameBody = z.object({
  hostName: Name,
  victimName: z.string().trim().min(1).max(60),
  victimTie: z.string().trim().min(3).max(200),
  mood: z.enum(MOODS),
  difficulty: z.enum(DIFFICULTIES).default("classic"),
  roomCount: z.number().int().min(3).max(5),
  minutesPerRoom: z.union([z.literal(8), z.literal(10), z.literal(15)]),
  settingId: z.string().default("manor"),
});

// ---------------------------------------------------------------------------
// Reading

type Loaded = { game: Game; guests: Guest[]; viewer: Guest | null };

async function load(d: Deps, code: string, token: string | null): Promise<Result<Loaded>> {
  const game = await d.store.gameByCode(normaliseCode(code));
  if (!game) return err("not_found");
  const guests = await d.store.guests(game.id);
  const h = token ? hashToken(token) : null;
  const viewer = guests.find(g => g.tokenHash === h) ?? null;
  const now = nowOf(d);
  if (viewer && now.getTime() - Date.parse(viewer.lastSeenAt) >= 15_000) {
    await d.store.markSeen(viewer, now.toISOString());
    // The seat could have changed while we were recording presence.
    const fresh = await d.store.guests(game.id);
    return ok({ game, guests: fresh, viewer: fresh.find(g => g.tokenHash === h) ?? null });
  }
  return ok({ game, guests, viewer });
}

async function openRequests(d: Deps, game: Game) {
  const now = nowOf(d).getTime();
  return (await d.store.requests(game.id)).filter(r => now - Date.parse(r.requestedAt) < 300_000);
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
  const { game, guests } = l.value;
  let { viewer } = l.value;
  const requests = token ? await openRequests(d, game) : [];
  const hash = token && hashToken(token);
  const pending = requests.find(r => r.tokenHash === hash);
  const reason = !viewer && !pending && hash ? await d.store.exitReason(game.id, hash) : null;
  // Approval may have landed between reading guests and requests.
  if (!viewer && !pending && hash && !reason) {
    viewer = (await d.store.guests(game.id)).find(g => g.tokenHash === hash) ?? null;
  }
  const votes = game.stage === "voting" || game.stage === "reveal" ? await d.store.votes(game.id) : [];
  return ok(buildView(game, guests, votes, viewer, pending, nowOf(d), requests, reason));
}

// ---------------------------------------------------------------------------
// Setting up

/** Checks a setup the way game creation does. Planned events reuse it. */
export function parseSetup(body: unknown): Result<{ setup: z.infer<typeof CreateGameBody>; story?: ReturnType<typeof storyById> }> {
  const raw = z.object({ storyId: z.string().optional() }).passthrough().safeParse(body);
  if (!raw.success) return err("bad_request");
  const story = raw.data.storyId ? storyById(raw.data.storyId) : undefined;
  if (raw.data.storyId !== undefined && (!story || raw.data.settingId !== story.settingId)) return err("bad_request");
  const parsed = CreateGameBody.safeParse(story ? {
    ...raw.data, victimName: story.victim.name, victimTie: story.victim.tie,
    mood: story.mood, difficulty: story.difficulty, roomCount: 4,
  } : body);
  if (!parsed.success) return err("bad_request");
  if (sharesVictimName(parsed.data.hostName, parsed.data.victimName)) return err("victim_name");
  return ok({ setup: parsed.data, story });
}

/** `hostToken` lets a planned event give its host the same seat on every start. */
export async function createGame(
  d: Deps,
  body: unknown,
  creatorKey: string,
  account?: string,
  hostToken?: string,
): Promise<Result<{ code: string; token: string; gameId: string }>> {
  const checked = parseSetup(body);
  if (!checked.ok) return checked;
  const { setup: b, story } = checked.value;
  const now = nowOf(d);
  const limits = d.limits ?? DEFAULT_LIMITS;

  const p = presetById(b.settingId);
  if (!p) return err("bad_request");
  const setting = { id: p.id, name: p.name, description: p.description };
  const rooms = presetRooms(p.id, b.roomCount);
  await d.store.deleteGamesBefore(new Date(now.getTime() - GAME_TTL_DAYS * 86_400_000).toISOString());

  const token = hostToken ?? newToken();
  const hostId = newId();
  const game: Game = {
    id: newId(),
    code: newCode(),
    stage: "lobby",
    roomIndex: 0,
    config: {
      storyId: story?.id,
      victim: { name: b.victimName, tie: b.victimTie },
      mood: b.mood,
      difficulty: b.difficulty,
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
    seatRevision: 0,
    creatorKey,
    createdAt: now.toISOString(),
  };

  for (let i = 0; ; i++) {
    try {
      if (!await d.store.insertGame(game, limits, account)) return err("rate_limited");
      break;
    } catch (e) {
      if (e instanceof HostingDenied) return err(e.reason);
      if (i >= 4) throw e;
      game.code = newCode(); // a code clash; try another
    }
  }
  await d.store.insertGuest({
    id: hostId, gameId: game.id, name: b.hostName, tokenHash: hashToken(token),
    joinedAt: now.toISOString(), lastSeenAt: nowOf(d).toISOString(),
  });
  return ok({ code: game.code, token, gameId: game.id });
}

export async function join(d: Deps, code: string, rawName: unknown, existing: string | null = null): Promise<Result<{ token: string }>> {
  const l = await load(d, code, existing);
  if (!l.ok) return l;
  const { game, guests, viewer } = l.value;
  if (existing && viewer) return ok({ token: existing });
  const name = Name.safeParse(rawName);
  if (!name.success) return err("bad_request");
  if (game.stage !== "lobby") return err("started");
  if (sharesVictimName(name.data, game.config.victim.name)) return err("victim_name");
  if (guests.length >= 8) return err("full");

  const token = newToken();
  const id = newId();
  const inserted = await d.store.insertGuest({
    id, gameId: game.id, name: name.data, tokenHash: hashToken(token),
    joinedAt: nowOf(d).toISOString(), lastSeenAt: nowOf(d).toISOString(),
  });
  if (inserted === "duplicate") return err("name_taken");

  if (inserted !== "ok") return err(inserted);
  return ok({ token });
}

export async function getSelfie(d: Deps, code: string, token: string | null, id: string): Promise<Result<string>> {
  const loaded = await load(d, code, token);
  if (!loaded.ok) return loaded;
  const { game, guests, viewer } = loaded.value;
  if (!viewer) return err("unauthorised");
  const owner = guests.find(g => game.config.appearances?.[g.id]?.selfieId === id);
  if (!id || !owner) return err("not_found");
  const photo = await d.store.readSelfie(game.id, owner.id, id);
  return photo ? ok(photo) : err("not_found");
}

// Only accept a small square JPEG. Re-encoding discards EXIF and trailing data.
async function cleanSelfie(data: string) {
  if (!data.startsWith("/9j/")) return null;
  const { default: sharp } = await import("sharp");
  try {
    const image = sharp(Buffer.from(data, "base64"), { limitInputPixels: 320 * 320 });
    const meta = await image.metadata();
    if (meta.format !== "jpeg" || meta.width !== 320 || meta.height !== 320) return null;
    return (await image.rotate().jpeg({ quality: 82 }).toBuffer()).toString("base64");
  } catch {
    return null;
  }
}

const AppearanceBody = z.object({
  portrait: z.number().int().min(0).lt(portraitCount),
  // Accept and discard the retired field from older lobby clients.
  accessory: z.number().int().min(0).max(4).optional(),
  selfieId: z.string().uuid().optional(),
  selfie: z.string().min(1).max(131072).optional(),
}).strict();

/** Only the authenticated player can choose their public appearance. */
export async function setAppearance(d: Deps, code: string, token: string | null, body: unknown): Promise<Result<View>> {
  const parsed = AppearanceBody.safeParse(body);
  let photo: string | null = null;
  if (!parsed.success) return err("bad_request");
  for (let attempt = 0; attempt < 5; attempt++) {
    const loaded = await load(d, code, token);
    if (!loaded.ok) return loaded;
    const { game, viewer } = loaded.value;
    if (!viewer) return err("unauthorised");
    if (game.stage !== "lobby") return err("started");
    const { selfie, selfieId, portrait } = parsed.data;
    if (selfieId && (selfie || selfieId !== game.config.appearances?.[viewer.id]?.selfieId)) return err("bad_request");
    if (selfie && !photo) {
      photo = await cleanSelfie(selfie);
      if (!photo) return err("bad_request");
    }
    const id = photo ? newId() : selfieId;
    const look = { portrait, ...(id && { selfieId: id }) };
    const updated = await d.store.saveAppearance(game, viewer, look, photo);
    if (updated) return view(d, code, token);
  }
  return err("busy");
}

export async function setDetective(d: Deps, code: string, token: string | null, guestId: unknown): Promise<Result<View>> {
  for (let i = 0; i < 5; i++) {
    const l = await load(d, code, token);
    if (!l.ok) return l;
    const { game, guests, viewer } = l.value;
    if (!viewer) return err("unauthorised");
    if (viewer.id !== game.hostGuestId) return err("not_yours");
    if (game.stage !== "lobby") return err("started");
    if (typeof guestId !== "string" || !guests.some((g) => g.id === guestId)) return err("bad_request");
    if (await d.store.updateGame(game.id, game.version, { detectiveGuestId: guestId })) return view(d, code, token);
  }
  return err("busy");
}

export async function removeGuest(d: Deps, code: string, token: string | null, guestId: unknown): Promise<Result<View>> {
  for (let i = 0; i < 5; i++) {
    const l = await load(d, code, token);
    if (!l.ok) return l;
    const { game, guests, viewer } = l.value;
    if (!viewer || viewer.id !== game.hostGuestId || guestId === viewer.id) return err("not_yours");
    if (game.stage !== "lobby") return err("started");
    if (typeof guestId !== "string" || !guests.some(g => g.id === guestId)) return err("bad_request");
    if (await d.store.changeSeat(game, { kind: "remove", guestId }, nowOf(d).toISOString())) return view(d, code, token);
  }
  return err("busy");
}

// ---------------------------------------------------------------------------
// Writing the mystery, one model call per request

/**
 * In the lobby, the host starts a run. While generating, any guest's phone may
 * call this to run the next attempt, so the evening does not stall if the
 * host's phone sleeps. Only one attempt runs at a time.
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
    if (game.config.storyId) {
      const cast = castStory(game.config, guests, detective);
      if (!cast) return err("bad_request");
      const saved = await d.store.updateGame(game.id, game.version, { ...cast, stage: "briefs" });
      return saved ? view(d, code, token) : err("busy");
    }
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
    if (game.gen.attempt >= MAX_ATTEMPTS_PER_RUN) {
      const failed = await d.store.updateGame(game.id, game.version, {
        stage: "lobby", murdererGuestId: null,
        gen: { ...game.gen, previous: null, startedAt: null, failed: true },
      });
      return failed ? view(d, code, token) : err("busy");
    }
    claimed = await d.store.updateGame(game.id, game.version, {
      stage: "generating",
      gen: { ...game.gen, attempt: game.gen.attempt + 1, startedAt: now.toISOString() },
    });
  } else {
    return err("started");
  }
  if (!claimed) return err("busy"); // another phone got there first

  const input = generationInput(claimed, guests);
  let result: AttemptResult | null = null;
  try {
    result = await (d.attempt ?? ((i, p) => attemptMystery(i, p)))(input, claimed.gen.previous);
  } catch {
    d.log?.(`Story attempt ${claimed.gen.attempt} failed during provider request`);
  }

  const gen = {
    ...claimed.gen,
    startedAt: null,
    usage: result ? addUsage(claimed.gen.usage, result.usage) : claimed.gen.usage,
    log: [
      ...claimed.gen.log,
      `run ${claimed.gen.run} attempt ${claimed.gen.attempt}: ${
        result ? (result.mystery ? "passed" : "validation failed") : "error"
      }`,
    ].slice(-30),
  };
  if (result && !result.mystery) {
    const check = result.next ? "validation" : result.stopReason === "max_tokens" ? "length" : "schema";
    d.log?.(`Story attempt ${claimed.gen.attempt} failed ${check}`);
  }

  if (result?.mystery) {
    // A stale request finishing late fails this version check and is ignored.
    await d.store.updateGame(claimed.id, claimed.version, {
      stage: "briefs",
      mystery: result.mystery,
      roomIndex: 0,
      gen: { ...gen, previous: null },
    });
  } else if (claimed.gen.attempt < MAX_ATTEMPTS_PER_RUN) {
    await d.store.updateGame(claimed.id, claimed.version, { gen: { ...gen, previous: result?.next ?? null } });
  } else {
    await d.store.updateGame(claimed.id, claimed.version, {
      stage: "lobby",
      murdererGuestId: null,
      gen: { ...gen, previous: null, failed: true },
    });
  }
  return view(d, code, token);
}

function generationInput(game: Game, guests: Guest[]): GenerationInput {
  const nameOf = (id: string | null) => guests.find((g) => g.id === id)?.name ?? "";
  return {
    victim: game.config.victim,
    mood: game.config.mood,
    difficulty: game.config.difficulty ?? "classic",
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
  const f = from as { confirmMissing?: unknown; stage?: unknown; roomIndex?: unknown } | null;
  if (!f || typeof f !== "object" || typeof f.stage !== "string" || typeof f.roomIndex !== "number") return err("bad_request");
  if (f.stage !== game.stage || ((game.stage === "room" || game.stage === "reveal") && f.roomIndex !== game.roomIndex)) return view(d, code, token);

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
      if (votes.length < l.value.guests.length && f.confirmMissing !== true) return err("votes_missing");
      patch = { stage: "reveal" };
      break;
    }
    case "reveal":
      if (isAnswerShown(game)) return err("not_ready");
      patch = { roomIndex: game.config.rooms.length };
      break;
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
  if (game.stage !== "voting") return err("voting_closed");
  const valid = guests.some((g) => g.id === suspectId && g.id !== viewer.id && g.id !== game.detectiveGuestId);
  if (typeof suspectId !== "string" || !valid) return err("bad_request");
  const r = await d.store.insertVote({ gameId: game.id, guestId: viewer.id, suspectGuestId: suspectId, createdAt: nowOf(d).toISOString() });
  if (r === "closed") return err("voting_closed");
  if (r === "duplicate") {
    const original = (await d.store.votes(game.id)).find(v => v.guestId === viewer.id);
    return original?.suspectGuestId === suspectId ? view(d, code, token) : err("sealed");
  }
  await touch(d, game);
  return view(d, code, token);
}

// ---------------------------------------------------------------------------
// Coming back in

export async function requestRejoin(d: Deps, code: string, guestId: unknown): Promise<Result<{ token: string; requestId: string }>> {
  const token = newToken();
  for (let i = 0; i < 5; i++) {
    const l = await load(d, code, null);
    if (!l.ok) return l;
    const { game, guests } = l.value;
    if (typeof guestId !== "string" || !guests.some(g => g.id === guestId)) return err("bad_request");
    const open = await openRequests(d, game);
    if (open.filter(r => r.guestId === guestId).length >= 3) return err("too_many_requests");
    let shortCode = newCode().slice(0, 4);
    while (open.some(r => r.shortCode === shortCode)) shortCode = newCode().slice(0, 4);
    const request: Rejoin = {
      id: newId(), guestId, tokenHash: hashToken(token), shortCode,
      requestedAt: nowOf(d).toISOString(), approvals: [],
    };
    if (await d.store.changeSeat(game, { kind: "request", request }, request.requestedAt)) {
      return ok({ token, requestId: request.id });
    }
  }
  return err("busy");
}

export async function cancelRejoin(d: Deps, code: string, token: string | null): Promise<Result<View>> {
  if (!token) return err("unauthorised");
  for (let i = 0; i < 5; i++) {
    const game = await d.store.gameByCode(normaliseCode(code));
    if (!game) return err("not_found");
    const request = (await openRequests(d, game)).find(r => r.tokenHash === hashToken(token));
    if (!request) return err("answered");
    if (await d.store.changeSeat(game, { kind: "answer", request, status: "refused" }, nowOf(d).toISOString())) {
      return view(d, code, null);
    }
  }
  return err("busy");
}

export async function answerRejoin(
  d: Deps, code: string, token: string | null, requestId: unknown, approve: unknown,
): Promise<Result<View>> {
  if (typeof requestId !== "string" || typeof approve !== "boolean") return err("bad_request");
  for (let i = 0; i < 5; i++) {
    const l = await load(d, code, token);
    if (!l.ok) return l;
    const { game, guests, viewer } = l.value;
    const request = (await openRequests(d, game)).find(r => r.id === requestId);
    if (!request) return err("answered");
    if (!viewer) return err("unauthorised");
    const now = nowOf(d);
    const rule = approversFor(game, guests, request.guestId, now);
    if (viewer.id !== request.guestId && !rule.ids.includes(viewer.id)) return err("not_yours");
    const approvals = new Set(request.approvals);
    approvals.add(viewer.id);
    const enough = rule.ids.filter(id => approvals.has(id)).length >= rule.required;
    const consent = !rule.active || approvals.has(request.guestId);
    const status = !approve ? "refused" : enough && consent ? "approved" : "open";
    request.approvals = [...approvals];
    if (await d.store.changeSeat(game, { kind: "answer", request, status }, now.toISOString())) {
      return view(d, code, token);
    }
  }
  return err("busy");
}

export async function television(d: Deps, code: string) {
  const result = await load(d, code, null);
  if (!result.ok) return result;
  const { game, guests } = result.value;
  const votes = isAnswerShown(game) ? await d.store.votes(game.id) : [];
  return ok(tvView({ ...game, guests, votes }, nowOf(d)));
}
