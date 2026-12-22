import type { Appearance } from "@/lib/appearance";
import type { Difficulty, Mood, Room } from "@/lib/engine/input";
import type { PreviousAttempt, Usage } from "@/lib/engine/generate";
import type { Mystery } from "@/lib/engine/schema";

export type Stage = "lobby" | "generating" | "briefs" | "room" | "voting" | "reveal";

/** What the host chose at setup. Not secret. */
export type GameConfig = {
  storyId?: string;
  appearances?: Record<string, Appearance>;
  victim: { name: string; tie: string };
  mood: Mood;
  difficulty?: Difficulty;
  /** A ready-made setting by id, or "custom" with the host's own words. */
  setting: { id: string; name: string; description: string };
  rooms: Room[];
  minutesPerRoom: number;
};

/** Progress of writing the mystery. Server only: `previous` and `log` hold story text. */
export type GenState = {
  run: number; // how many times the host has pressed "Summon"
  attempt: number; // attempts within the current run
  startedAt: string | null; // set while an attempt is running
  previous: PreviousAttempt;
  failed: boolean; // the last run gave up; the host may try again
  usage: Usage;
  log: string[];
};

export type Game = {
  id: string;
  code: string;
  stage: Stage;
  roomIndex: number;
  config: GameConfig;
  mystery: Mystery | null;
  gen: GenState;
  hostGuestId: string | null;
  detectiveGuestId: string | null;
  murdererGuestId: string | null;
  roomStartedAt: string | null;
  version: number;
  seatRevision: number;
  creatorKey: string;
  createdAt: string;
};

export type Guest = {
  id: string;
  gameId: string;
  name: string;
  tokenHash: string;
  joinedAt: string;
  lastSeenAt: string;
};

export type Rejoin = {
  id: string;
  guestId: string;
  tokenHash: string;
  shortCode: string;
  requestedAt: string;
  approvals: string[];
};

export type ExitReason = "removed" | "replaced";
export type SeatChange =
  | { kind: "remove"; guestId: string }
  | { kind: "request"; request: Rejoin }
  | { kind: "answer"; request: Rejoin; status: "open" | "approved" | "refused" };

export type Vote = { gameId: string; guestId: string; suspectGuestId: string; createdAt: string };

export type GamePatch = Partial<Omit<Game, "id" | "code" | "version" | "seatRevision" | "creatorKey" | "createdAt">>;
/** Storage. The Supabase version runs in production; the memory version runs in tests. */
export interface Store extends EventStore {
  insertGame(game: Game, limits: { perCreatorPerDay: number; perDay: number }, account?: string): Promise<boolean>;
  gameByCode(code: string): Promise<Game | null>;
  /**
   * Applies the patch only if the game is still at expectedVersion, and moves
   * it to the next version. Returns the updated game, or null if someone else
   * changed it first.
   */
  updateGame(id: string, expectedVersion: number, patch: GamePatch): Promise<Game | null>;
  insertGuest(guest: Guest): Promise<"ok" | "duplicate" | "started" | "full">;
  saveAppearance(game: Game, viewer: Guest, look: Appearance, photo: string | null): Promise<boolean>;
  readSelfie(gameId: string, guestId: string, selfieId: string): Promise<string | null>;
  guests(gameId: string): Promise<Guest[]>;
  markSeen(guest: Guest, now: string): Promise<void>;
  requests(gameId: string): Promise<Rejoin[]>;
  exitReason(gameId: string, hash: string): Promise<ExitReason | null>;
  // Compare both revisions under the game row lock. Retry stale decisions from scratch.
  changeSeat(game: Game, change: SeatChange, now: string): Promise<boolean>;
  insertVote(vote: Vote): Promise<"ok" | "duplicate" | "closed">;
  votes(gameId: string): Promise<Vote[]>;
  deleteGamesBefore(before: string): Promise<void>;
}

/** A party planned ahead. Kept apart from live game state; a game is created only when the host starts it. */
export type EventStatus = "planned" | "cancelled";
export type RsvpAnswer = "going" | "maybe" | "no";

/** The case the host chose, in the same shape the game setup takes (without the host's name). Not secret. */
export type EventSetup = Record<string, unknown> & { settingId: string; storyId?: string };

export type PlannedEvent = {
  id: string;
  code: string;
  hostTokenHash: string;
  hostName: string;
  title: string;
  startsAt: string; // UTC instant
  timeZone: string; // the host's IANA time zone
  venue: string;
  notes: string;
  setup: EventSetup;
  status: EventStatus;
  gameId: string | null; // cleared when the game expires
  gameCode: string | null; // set once, when the host starts the game
  version: number;
  creatorKey: string;
  createdAt: string;
  /** A signed-in host's profile, so they can manage the party from any device. */
  hostProfileId: string | null;
};

/** A guest's answer on a ready-made party's guest list. Everyone is assumed to come. */
export type ListAnswer = "pending" | "going" | "no";

/**
 * One person on a ready-made party's guest list, host included. The casting is
 * fixed when the list is made and never leaves the server.
 */
export type ListedGuest = {
  id: string;
  eventId: string;
  position: number;
  name: string;
  seat: string; // the case's seat token, "{{p1}}".."{{p8}}"
  isHost: boolean;
  isDetective: boolean;
  rev: number; // bumped when the card goes to someone else, which retires the old link
  tokenHash: string;
  answer: ListAnswer;
  updatedAt: string;
};

export type Rsvp = {
  id: string;
  eventId: string;
  name: string; // first name only
  answer: RsvpAnswer;
  tokenHash: string;
  createdAt: string;
  updatedAt: string;
};

export type EventPatch = Partial<Pick<PlannedEvent, "title" | "startsAt" | "timeZone" | "venue" | "notes" | "status">>;

/** Event storage, the same two implementations as games. */
export interface EventStore {
  insertEvent(event: PlannedEvent, limits: { perCreatorPerDay: number }): Promise<boolean>;
  eventByCode(code: string): Promise<PlannedEvent | null>;
  /** Versioned like updateGame. Refuses once a game is linked. */
  updateEvent(id: string, expectedVersion: number, patch: EventPatch): Promise<PlannedEvent | null>;
  /** Links a game once. Returns the game code that won, or null if the event is cancelled or gone. */
  linkEventGame(id: string, gameId: string, gameCode: string): Promise<string | null>;
  rsvps(eventId: string): Promise<Rsvp[]>;
  insertRsvp(rsvp: Rsvp, limit: number): Promise<"ok" | "duplicate" | "full" | "closed">;
  updateRsvp(eventId: string, tokenHash: string, answer: RsvpAnswer, at: string): Promise<boolean>;
  deleteEventsBefore(before: string): Promise<void>;
  /** Removes a lobby that lost a start race. */
  deleteGame(id: string): Promise<void>;
  /** The guest list, in order. */
  listed(eventId: string): Promise<ListedGuest[]>;
  /** Replaces the whole list while the event is planned, unstarted and still at expectedVersion. */
  replaceList(eventId: string, expectedVersion: number, rows: ListedGuest[]): Promise<boolean>;
  /** Gives one card to someone else: a new name and link, answer reset. Never the host's. */
  swapListed(eventId: string, id: string, expectedRev: number, name: string, tokenHash: string, at: string):
    Promise<"ok" | "duplicate" | "stale" | "closed">;
  answerListed(eventId: string, tokenHash: string, answer: ListAnswer, at: string): Promise<boolean>;
  /** Attaches the event to a host's profile, once. */
  attachEventProfile(eventId: string, profileId: string): Promise<boolean>;
}
