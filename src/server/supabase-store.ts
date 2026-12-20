import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Game, GamePatch, Generation, Guest, GuestPatch, Store, Vote } from "./types";

type Row = Record<string, unknown>;

const gameToRow = (g: GamePatch & Partial<Game>): Row => {
  const map: Record<string, string> = {
    id: "id", code: "code", stage: "stage", roomIndex: "room_index", config: "config", mystery: "mystery",
    gen: "gen", hostGuestId: "host_guest_id", detectiveGuestId: "detective_guest_id",
    murdererGuestId: "murderer_guest_id", roomStartedAt: "room_started_at", version: "version",
    creatorKey: "creator_key", createdAt: "created_at",
  };
  const row: Row = {};
  for (const [k, v] of Object.entries(g)) if (v !== undefined && map[k]) row[map[k]] = v;
  return row;
};

const rowToGame = (r: Row): Game => ({
  id: r.id as string,
  code: r.code as string,
  stage: r.stage as Game["stage"],
  roomIndex: r.room_index as number,
  config: r.config as Game["config"],
  mystery: (r.mystery ?? null) as Game["mystery"],
  gen: r.gen as Game["gen"],
  hostGuestId: (r.host_guest_id ?? null) as string | null,
  detectiveGuestId: (r.detective_guest_id ?? null) as string | null,
  murdererGuestId: (r.murderer_guest_id ?? null) as string | null,
  roomStartedAt: (r.room_started_at ?? null) as string | null,
  version: r.version as number,
  creatorKey: r.creator_key as string,
  createdAt: r.created_at as string,
});

const rowToGuest = (r: Row): Guest => ({
  id: r.id as string,
  gameId: r.game_id as string,
  name: r.name as string,
  tokenHash: r.token_hash as string,
  joinedAt: r.joined_at as string,
  rejoinTokenHash: (r.rejoin_token_hash ?? null) as string | null,
  rejoinRequestedAt: (r.rejoin_requested_at ?? null) as string | null,
});

const UNIQUE_VIOLATION = "23505";

function fail(what: string, error: { message: string } | null): never {
  throw new Error(`Database ${what} failed: ${error?.message ?? "unknown error"}`);
}

/** Production store. Uses the secret key, so it must only ever run on the server. */
export class SupabaseStore implements Store {
  private db: SupabaseClient;

  constructor(url: string, secretKey: string) {
    this.db = createClient(url, secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      // Next.js caches fetch() results by default. A game changes every few
      // seconds, so every read must go to the database.
      global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
    });
  }

  async insertGame(game: Game) {
    const { error } = await this.db.from("games").insert(gameToRow(game));
    if (error) fail("insert game", error);
  }

  async gameByCode(code: string) {
    const { data, error } = await this.db.from("games").select("*").eq("code", code).maybeSingle();
    if (error) fail("read game", error);
    return data ? rowToGame(data) : null;
  }

  async updateGame(id: string, expectedVersion: number, patch: GamePatch) {
    const { data, error } = await this.db
      .from("games")
      .update({ ...gameToRow(patch), version: expectedVersion + 1 })
      .eq("id", id)
      .eq("version", expectedVersion)
      .select("*")
      .maybeSingle();
    if (error) fail("update game", error);
    return data ? rowToGame(data) : null;
  }

  async insertGuest(guest: Guest) {
    const { error } = await this.db.from("guests").insert({
      id: guest.id, game_id: guest.gameId, name: guest.name, token_hash: guest.tokenHash,
      joined_at: guest.joinedAt, rejoin_token_hash: guest.rejoinTokenHash, rejoin_requested_at: guest.rejoinRequestedAt,
    });
    if (error?.code === UNIQUE_VIOLATION) return "duplicate" as const;
    if (error) fail("insert guest", error);
    return "ok" as const;
  }

  async guests(gameId: string) {
    const { data, error } = await this.db.from("guests").select("*").eq("game_id", gameId).order("joined_at");
    if (error) fail("read guests", error);
    return (data ?? []).map(rowToGuest);
  }

  async updateGuest(id: string, patch: GuestPatch) {
    const row: Row = {};
    if (patch.tokenHash !== undefined) row.token_hash = patch.tokenHash;
    if (patch.rejoinTokenHash !== undefined) row.rejoin_token_hash = patch.rejoinTokenHash;
    if (patch.rejoinRequestedAt !== undefined) row.rejoin_requested_at = patch.rejoinRequestedAt;
    const { error } = await this.db.from("guests").update(row).eq("id", id);
    if (error) fail("update guest", error);
  }

  async deleteGuest(id: string) {
    const { error } = await this.db.from("guests").delete().eq("id", id);
    if (error) fail("delete guest", error);
  }

  async insertVote(vote: Vote) {
    const { error } = await this.db.from("votes").insert({
      game_id: vote.gameId, guest_id: vote.guestId, suspect_guest_id: vote.suspectGuestId, created_at: vote.createdAt,
    });
    if (error?.code === UNIQUE_VIOLATION) return "duplicate" as const;
    if (error) fail("insert vote", error);
    return "ok" as const;
  }

  async votes(gameId: string) {
    const { data, error } = await this.db.from("votes").select("*").eq("game_id", gameId);
    if (error) fail("read votes", error);
    return (data ?? []).map((r: Row) => ({
      gameId: r.game_id as string, guestId: r.guest_id as string,
      suspectGuestId: r.suspect_guest_id as string, createdAt: r.created_at as string,
    }));
  }

  async saveGeneration(gen: Generation) {
    const { error } = await this.db.from("generations").upsert(
      {
        game_id: gen.gameId, run: gen.run, status: gen.status, attempts: gen.attempts, last_error: gen.lastError,
        usage: gen.usage, started_at: gen.startedAt, updated_at: gen.updatedAt, finished_at: gen.finishedAt,
      },
      { onConflict: "game_id,run" },
    );
    if (error) fail("save generation", error);
  }

  async generation(gameId: string, run: number) {
    const { data, error } = await this.db
      .from("generations").select("*").eq("game_id", gameId).eq("run", run).maybeSingle();
    if (error) fail("read generation", error);
    if (!data) return null;
    const r = data as Row;
    return {
      gameId: r.game_id as string, run: r.run as number, status: r.status as Generation["status"],
      attempts: r.attempts as number, lastError: (r.last_error ?? null) as string | null,
      usage: r.usage as Generation["usage"], startedAt: r.started_at as string,
      updatedAt: r.updated_at as string, finishedAt: (r.finished_at ?? null) as string | null,
    };
  }

  async countGamesSince(since: string, creatorKey?: string) {
    let q = this.db.from("games").select("id", { count: "exact", head: true }).gte("created_at", since);
    if (creatorKey !== undefined) q = q.eq("creator_key", creatorKey);
    const { count, error } = await q;
    if (error) fail("count games", error);
    return count ?? 0;
  }

  async deleteGamesBefore(before: string) {
    const { error } = await this.db.from("games").delete().lt("created_at", before);
    if (error) fail("delete old games", error);
  }
}
