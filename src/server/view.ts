import { portraitCount, type Appearance } from "@/lib/appearance";
import type { Room } from "@/lib/engine/input";
import type { Character as MysteryCharacter } from "@/lib/engine/schema";
import { faqFor, storyById, type FaqItem } from "./stories";
import type { Game, Guest, Vote, Rejoin, ExitReason } from "./types";

/**
 * What one phone may see. This is the line that keeps the game honest: the
 * full mystery never leaves the server, and each guest gets only their own
 * character and only the clues for rooms already reached. The solution is
 * added only at the reveal.
 */

export type PublicGuest = { appearance?: Appearance; id: string; name: string; surname: string | null };

/** What a guest or the culprit can talk about. Both get the same shape, so their screens look alike. */
export type Character = {
  surname: string;
  roleLine: string;
  personality: string;
  secret: string;
  evening: string; // the culprit's is their cover story
  talkAbout: string[];
  ask: { name: string; question: string } | null;
};

/** The viewer's own handbook for the current stage. Same shape for every role. */
export type Faq = { character: FaqItem[]; rules: FaqItem[] };

export type GuestRole =
  | { kind: "unassigned" }
  | ({ kind: "guest"; clues: { roomId: string; text: string }[] } & Character)
  | ({
      kind: "murderer";
      whatYouDid: string;
      coverStory: string;
      tips: { roomId: string; text: string }[];
    } & Character)
  | {
      kind: "detective";
      surname: string;
      roleLine: string;
      previousExhibits: { roomId: string; text: string }[];
      room: { roomId: string; readAloud: string; questions: string[]; publicEvidence: string[] } | null;
    };

export type BaseView = {
  code: string;
  stage: Game["stage"];
  version: number;
  serverNow: string;
  guests: PublicGuest[];
  hostId: string | null;
  detectiveId: string | null;
  victimName: string;
  /** How the victim is known to the group. Public: the host typed it in the lobby. */
  victimTie: string;
  /** The household staff named in the story. Public: they appear in the clues. */
  staff: { name: string; role: string }[];
  settingName: string;
  minutesPerRoom: number;
  rooms: Room[]; // the plan of the house; not secret
  roomIndex: number;
  roomStartedAt: string | null;
  title: string | null;
  generation: { running: boolean; attempt: number; failed: boolean; canRetry: boolean };
  /** Whether sign-in is switched on for this server, so links to it can show. */
  accounts: boolean;
};

export type VotingView = {
  suspects: PublicGuest[];
  mine: string | null;
  sealed: number;
  expected: number;
  /** Who has not answered yet. Names only; never what anyone chose. */
  waiting: string[];
};

export type AwardKind = "fooled_everyone" | "first_right" | "wrongly_accused";

export type RevealView = {
  /** False while only the detective has the answer, to read aloud. */
  shown: boolean;
  awards: { kind: AwardKind; guestIds: string[] }[];
  secrets: { guestId: string; text: string }[];
  murderer: PublicGuest;
  motive: string;
  method: string;
  weapon: string;
  readAloud: string;
  howItFits: string[];
  caught: boolean;
  rightCount: number;
  juryCount: number;
  tally: { guestId: string; named: string | null; right: boolean }[];
  youWereRight: boolean | null;
};

export type View =
  | (BaseView & { auth: "none"; reason: ExitReason | null })
  | (BaseView & { auth: "pending"; requestedAs: PublicGuest; shortCode: string; instructions: string })
  | (BaseView & {
      auth: "guest";
      you: { id: string; name: string; isHost: boolean; isDetective: boolean };
      role: GuestRole;
      /** Only the viewer's own questions, only for this stage. Empty for a story with no handbook. */
      faq: Faq;
      rejoinRequests: { requestId: string; shortCode: string; name: string; own: boolean; waiting: boolean }[];
      voting: VotingView | null;
      reveal: RevealView | null;
    });

export const MAX_RUNS = 3;
export const MAX_ATTEMPTS_PER_RUN = 3;
/** An attempt that has not reported back after this long is treated as lost. */
export const ATTEMPT_STALE_MS = 330_000;

// Apply at read time so existing games use the same casing on every phone.
function characterOf(game: Game, name: string): MysteryCharacter | undefined {
  const c = game.mystery?.characters.find(character => character.guest === name);
  if (!c) return undefined;
  const first = name.trim().split(/\s+/)[0]!;
  return first === first.toLowerCase() && first !== first.toUpperCase()
    ? { ...c, surname: c.surname.toLowerCase() }
    : c;
}

const publicGuest = (game: Game, g: Guest, joined = true): PublicGuest => ({
  id: g.id,
  name: g.name,
  appearance: joined ? game.config.appearances?.[g.id] : undefined,
  surname: characterOf(game, g.name)?.surname ?? null,
});

/** Index of the last room whose clue is visible, or -1 for none yet. */
function revealedThrough(game: Game): number {
  if (game.stage === "room") return game.roomIndex;
  if (game.stage === "voting" || game.stage === "reveal") return game.config.rooms.length - 1;
  return -1;
}

/** The detective reads the answer first. Moving one step past the last room shows it to everyone. */
export const isAnswerShown = (game: Game) => game.stage === "reveal" && game.roomIndex >= game.config.rooms.length;

export function generationRunning(game: Game, now: Date): boolean {
  return (
    game.stage === "generating" &&
    game.gen.startedAt !== null &&
    now.getTime() - new Date(game.gen.startedAt).getTime() < ATTEMPT_STALE_MS
  );
}

export function approversFor(game: Game, guests: Guest[], target: string, now: Date) {
  const recent = (g: Guest) => now.getTime() - Date.parse(g.lastSeenAt) < 30_000;
  const others = guests.filter(g => g.id !== target);
  const leaders = others.filter(g => recent(g) && (g.id === game.hostGuestId || g.id === game.detectiveGuestId));
  return {
    ids: (leaders.length ? leaders : others).map(g => g.id),
    required: leaders.length || (game.stage === "lobby" && others.length < 2) ? 1 : 2,
    active: guests.some(g => g.id === target && recent(g)),
  };
}

function characterFields(c: MysteryCharacter, evening: string): Character {
  // Older mysteries were written before these fields existed.
  const ask = c.ask as MysteryCharacter["ask"] | null | undefined;
  return {
    surname: c.surname,
    roleLine: c.roleLine,
    personality: c.personality ?? "",
    secret: c.secret ?? "",
    evening,
    talkAbout: c.talkAbout ?? [],
    ask: ask?.guest && ask.question ? { name: ask.guest, question: ask.question } : null,
  };
}

/** The viewer's own handbook. Seat tokens in answers become the names of the players in those seats. */
function faqOf(game: Game, name: string): Faq {
  const none: Faq = { character: [], rules: [] };
  const storyId = game.config.storyId;
  const characters = game.mystery?.characters;
  const file = storyId && characters ? storyById(storyId, characters.length) : undefined;
  const index = characters?.findIndex(c => c.guest === name) ?? -1;
  const seat = file?.mystery.characters[index]?.guest;
  if (!storyId || !characters || !file || !seat) return none;
  const names = new Map(file.mystery.characters.map((c, i) => [c.guest, characters[i]!.guest]));
  const fill = (items: FaqItem[]) => items.map(i => ({
    q: i.q, a: i.a.replace(/\{\{p[1-8]\}\}/g, token => names.get(token) ?? ""),
  }));
  const faq = faqFor(storyId, characters.length, seat, game.stage);
  return { character: fill(faq.character), rules: fill(faq.rules) };
}

export function verdict(game: Game, guests: Guest[], votes: Vote[]) {
  const murdererId = game.murdererGuestId;
  const jury = guests.filter((g) => g.id !== murdererId);
  const named = new Map(votes.map((v) => [v.guestId, v.suspectGuestId]));
  const tally = jury.map((g) => {
    const n = named.get(g.id) ?? null;
    return { guestId: g.id, named: n, right: n === murdererId };
  });
  const rightCount = tally.filter((t) => t.right).length;
  return { tally, rightCount, juryCount: jury.length, caught: rightCount * 2 > jury.length };
}

/** Small prizes, worked out from the ballots alone. */
function awardsFor(game: Game, guests: Guest[], votes: Vote[]): RevealView["awards"] {
  const culprit = game.murdererGuestId!;
  const ballots = votes.filter(v => v.guestId !== culprit).sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  if (!ballots.length) return [];
  const right = ballots.find(v => v.suspectGuestId === culprit);
  const awards: RevealView["awards"] = [
    right ? { kind: "first_right", guestIds: [right.guestId] } : { kind: "fooled_everyone", guestIds: [culprit] },
  ];
  const blamed = guests.filter(g => g.id !== culprit)
    .map(g => ({ id: g.id, count: ballots.filter(v => v.suspectGuestId === g.id).length }));
  const most = Math.max(...blamed.map(b => b.count));
  if (most) awards.push({ kind: "wrongly_accused", guestIds: blamed.filter(b => b.count === most).map(b => b.id) });
  return awards;
}

export function buildView(
  game: Game,
  guests: Guest[],
  votes: Vote[],
  viewer: Guest | null,
  pending: Rejoin | undefined,
  now: Date,
  requests: Rejoin[],
  reason: ExitReason | null,
): View {
  const running = generationRunning(game, now);
  const base: BaseView = {
    code: game.code,
    stage: game.stage,
    version: game.version,
    serverNow: now.toISOString(),
    guests: guests.map((g) => publicGuest(game, g, !!viewer)),
    hostId: game.hostGuestId,
    detectiveId: game.detectiveGuestId,
    victimName: game.config.victim.name,
    victimTie: game.config.victim.tie,
    staff: (game.mystery?.npcs ?? []).map(n => ({ name: n.name, role: n.role })),
    settingName: typeof game.config.setting === "string" ? "Country manor" : game.config.setting.name,
    minutesPerRoom: game.config.minutesPerRoom,
    rooms: game.config.rooms,
    roomIndex: game.roomIndex,
    roomStartedAt: game.roomStartedAt,
    title: game.mystery?.title ?? null,
    // Mirrors accountsEnabled() in accounts.ts, which can't be imported here (next/headers).
    accounts: !!(process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY && process.env.SUPABASE_PUBLISHABLE_KEY),
    generation: {
      running,
      attempt: game.gen.attempt,
      failed: game.gen.failed,
      canRetry: game.stage === "lobby" && game.gen.failed && game.gen.run < MAX_RUNS,
    },
  };

  if (!viewer) {
    const target = guests.find(g => g.id === pending?.guestId);
    if (pending && target) {
      const rule = approversFor(game, guests, target.id, now);
      const who = rule.required === 2 ? "two other players" :
        guests.filter(g => rule.ids.includes(g.id)).map(g => g.name).join(" or ") || "another player";
      const consent = rule.active && !pending.approvals.includes(target.id);
      return {
        ...base, auth: "pending", requestedAs: publicGuest(game, target, false), shortCode: pending.shortCode,
        instructions: `Show this code to ${who}.${consent ? " Confirm on your old phone if it’s still active." : ""}`,
      };
    }
    return { ...base, auth: "none", reason };
  }

  const isDetective = viewer.id === game.detectiveGuestId;
  const through = revealedThrough(game);
  const c = characterOf(game, viewer.name);
  let role: GuestRole = { kind: "unassigned" };

  if (c && game.mystery) {
    if (c.kind === "detective") {
      const r = game.stage === "room" ? game.mystery.detective.rooms[game.roomIndex] : undefined;
      role = {
        kind: "detective",
        surname: c.surname,
        roleLine: c.roleLine,
        previousExhibits: game.mystery.detective.rooms
          .slice(0, r ? through : through + 1)
          .flatMap(room => room.publicEvidence.map(e => ({ roomId: room.roomId, text: e.text }))),
        room: r
          ? { roomId: r.roomId, readAloud: r.readAloud, questions: r.questions, publicEvidence: r.publicEvidence.map((p) => p.text) }
          : null,
      };
    } else if (c.kind === "murderer" && c.murderer) {
      role = {
        kind: "murderer",
        ...characterFields(c, c.murderer.coverStory),
        whatYouDid: c.murderer.whatYouDid,
        coverStory: c.murderer.coverStory,
        tips: c.murderer.tips.slice(0, through + 1).map((t) => ({ roomId: t.roomId, text: t.text })),
      };
    } else {
      role = {
        kind: "guest",
        ...characterFields(c, c.evening ?? ""),
        clues: c.clues.slice(0, through + 1).map((x) => ({ roomId: x.roomId, text: x.text })),
      };
    }
  }

  const rejoinRequests = requests.flatMap(r => {
    const target = guests.find(g => g.id === r.guestId);
    if (!target) return [];
    const rule = approversFor(game, guests, target.id, now);
    const own = target.id === viewer.id;
    if (!own && !rule.ids.includes(viewer.id)) return [];
    const waiting = r.approvals.includes(viewer.id) &&
      (own || (rule.active && !r.approvals.includes(target.id)) || rule.required === 2);
    return [{ requestId: r.id, shortCode: r.shortCode, name: target.name, own, waiting }];
  });

  let voting: VotingView | null = null;
  if (game.stage === "voting") {
    const mine = votes.find((v) => v.guestId === viewer.id)?.suspectGuestId ?? null;
    voting = {
      suspects: guests.filter((g) => g.id !== viewer.id && g.id !== game.detectiveGuestId).map((g) => publicGuest(game, g)),
      mine,
      sealed: votes.length,
      expected: guests.length,
      waiting: guests.filter((g) => !votes.some((x) => x.guestId === g.id)).map((g) => g.name),
    };
  }

  let reveal: RevealView | null = null;
  const shown = isAnswerShown(game);
  if (game.stage === "reveal" && game.mystery && (shown || isDetective)) {
    const s = game.mystery.solution;
    const v = verdict(game, guests, votes);
    const murderer = guests.find((g) => g.id === game.murdererGuestId);
    const mine = v.tally.find((t) => t.guestId === viewer.id);
    reveal = {
      shown,
      awards: awardsFor(game, guests, votes),
      secrets: guests.flatMap(g => {
        const text = characterOf(game, g.name)?.secret;
        return text ? [{ guestId: g.id, text }] : [];
      }),
      murderer: murderer ? publicGuest(game, murderer) : { id: "", name: s.murderer, surname: null },
      motive: s.motive,
      method: s.method,
      weapon: s.weapon,
      readAloud: s.readAloud,
      // Games saved before evidence citations contain plain strings.
      howItFits: s.howItFits.map(line => {
        if (typeof line === "string") return line;
        const room = game.config.rooms.find(r => r.id === line.roomId);
        const source = line.guest || `Exhibit ${line.exhibit}`;
        return `${line.text} (${source} · ${room?.name ?? line.roomId})`;
      }),
      ...v,
      youWereRight: mine ? mine.right : null,
    };
  }

  return {
    ...base,
    auth: "guest",
    you: { id: viewer.id, name: viewer.name, isHost: viewer.id === game.hostGuestId, isDetective },
    role,
    faq: faqOf(game, viewer.name),
    rejoinRequests,
    voting,
    reveal,
  };
}

/** A TV has no seat. Only the detective receives exhibits, so use reached read-alouds. */
export function tvView(game: Game & { guests: Guest[]; votes: Vote[] }, now: Date) {
  const through = revealedThrough(game);
  const firstName = (name: string) => name.trim().split(/\s+/)[0]!;
  const culprit = isAnswerShown(game) && game.guests.find(g => g.id === game.murdererGuestId);
  return {
    title: game.mystery?.title ?? null,
    settingName: typeof game.config.setting === "string" ? "Country manor" : game.config.setting.name,
    stage: game.stage,
    serverNow: now.toISOString(),
    minutesPerRoom: game.config.minutesPerRoom,
    roomStartedAt: game.stage === "room" ? game.roomStartedAt : null,
    roomIndex: game.stage === "room" ? game.roomIndex : null,
    rooms: game.config.rooms.map((room, i) => ({
      name: room.name,
      readAloud: i <= through ? game.mystery?.detective.rooms[i]?.readAloud ?? null : null,
    })),
    guests: game.guests.map((g, i) => ({
      name: firstName(g.name),
      portrait: game.config.appearances?.[g.id]?.portrait ?? i % portraitCount,
    })),
    reveal: culprit ? {
      culprit: firstName(culprit.name),
      caught: verdict(game, game.guests, game.votes).caught,
    } : null,
  };
}

export type TVView = ReturnType<typeof tvView>;
