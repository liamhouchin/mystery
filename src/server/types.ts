import type { Mood, Room } from "@/lib/engine/input";
import type { PreviousAttempt, Usage } from "@/lib/engine/generate";
import type { Mystery } from "@/lib/engine/schema";

export type Stage = "lobby" | "generating" | "briefs" | "room" | "voting" | "reveal";

/** What the host chose at setup. Not secret. */
export type GameConfig = {
  victim: { name: string; tie: string };
  mood: Mood;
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
  creatorKey: string;
  createdAt: string;
};

export type Guest = {
  id: string;
  gameId: string;
  name: string;
  tokenHash: string;
  joinedAt: string;
  rejoinTokenHash: string | null;
  rejoinRequestedAt: string | null;
};

export type Vote = { gameId: string; guestId: string; suspectGuestId: string; createdAt: string };

/**
 * The status row for one run of writing the mystery: one row per game and
 * run. Server only. Holds no story text, so payments and ops can read it.
 */
export type Generation = {
  gameId: string;
  run: number;
  status: "running" | "passed" | "failed";
  attempts: number;
  /** Short reason the last attempt failed ("error", "checks failed"); never story text. */
  lastError: string | null;
  usage: Usage;
  startedAt: string;
  updatedAt: string;
  finishedAt: string | null;
};

export type GamePatch = Partial<Omit<Game, "id" | "code" | "version" | "creatorKey" | "createdAt">>;
export type GuestPatch = Partial<Pick<Guest, "tokenHash" | "rejoinTokenHash" | "rejoinRequestedAt">>;

/** Storage. The Supabase version runs in production; the memory version runs in tests. */
export interface Store {
  insertGame(game: Game): Promise<void>;
  gameByCode(code: string): Promise<Game | null>;
  /**
   * Applies the patch only if the game is still at expectedVersion, and moves
   * it to the next version. Returns the updated game, or null if someone else
   * changed it first.
   */
  updateGame(id: string, expectedVersion: number, patch: GamePatch): Promise<Game | null>;
  insertGuest(guest: Guest): Promise<"ok" | "duplicate">;
  guests(gameId: string): Promise<Guest[]>;
  updateGuest(id: string, patch: GuestPatch): Promise<void>;
  deleteGuest(id: string): Promise<void>;
  insertVote(vote: Vote): Promise<"ok" | "duplicate">;
  votes(gameId: string): Promise<Vote[]>;
  /** Inserts or replaces the status row for (gameId, run). */
  saveGeneration(gen: Generation): Promise<void>;
  generation(gameId: string, run: number): Promise<Generation | null>;
  countGamesSince(since: string, creatorKey?: string): Promise<number>;
  deleteGamesBefore(before: string): Promise<void>;
}
