import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { HostingDenied, dailyLimit } from "./hosting";
import type { Appearance } from "@/lib/appearance";
import type { Game, GamePatch, Guest, Rejoin, SeatChange, ExitReason, Store, Vote } from "./types";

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
  seatRevision: r.seat_revision as number,
  creatorKey: r.creator_key as string,
  createdAt: r.created_at as string,
});

const rowToGuest = (r: Row): Guest => ({
  id: r.id as string,
  gameId: r.game_id as string,
  name: r.name as string,
  tokenHash: r.token_hash as string,
  joinedAt: r.joined_at as string,
  lastSeenAt: r.last_seen_at as string,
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

  async insertGame(game: Game, limits: Parameters<Store["insertGame"]>[1], account?: string) {
    const { data, error } = await this.db.rpc("reserve_lobby", {
      candidate: gameToRow(game), account: account ?? null, creator_limit: limits.perCreatorPerDay,
      daily_limit: limits.perDay, enforce: process.env.ENFORCE_PASSES === "true",
    });
    if (error) fail("insert game", error);
    if (data !== "ok") throw new HostingDenied(data);
    return true;
  }

  async gameByCode(code: string) {
    const { data, error } = await this.db.from("games").select("*").eq("code", code).maybeSingle();
    if (error) fail("read game", error);
    return data ? rowToGame(data) : null;
  }

  async updateGame(id: string, expectedVersion: number, patch: GamePatch) {
    // Model completion has a gen patch. A ready-made cast goes straight to briefs.
    if (patch.stage === "generating" || (patch.stage === "briefs" && !patch.gen)) {
      const { data, error } = await this.db.rpc("start_case", {
        gid: id, expected_version: expectedVersion, patch: gameToRow(patch),
        daily_limit: dailyLimit, enforce: process.env.ENFORCE_PASSES === "true",
      });
      if (error) fail("start game", error);
      if (data?.denied) throw new HostingDenied(data.denied);
      return data ? rowToGame(data) : null;
    }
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
    const { data, error } = await this.db.rpc("join_seat", {
      gid: guest.gameId, seat: guest.id, player: guest.name, digest: guest.tokenHash, at_time: guest.joinedAt,
    });
    if (error) fail("join seat", error);
    return data as "ok" | "duplicate" | "started" | "full";
  }

  async saveAppearance(game: Game, viewer: Guest, look: Appearance, photo: string | null) {
    const { data, error } = await this.db.rpc("save_appearance", {
      gid: game.id, seat: viewer.id, digest: viewer.tokenHash, expected_version: game.version, look, photo,
    });
    if (error) fail("save appearance", error);
    return data === true;
  }

  async readSelfie(gameId: string, guestId: string, selfieId: string) {
    const { data, error } = await this.db.from("guests").select("selfie")
      .eq("game_id", gameId).eq("id", guestId).eq("selfie_id", selfieId).maybeSingle();
    if (error) fail("read selfie", error);
    return data?.selfie ?? null;
  }

  async guests(gameId: string) {
    const { data, error } = await this.db.from("guests")
      .select("id,game_id,name,token_hash,joined_at,last_seen_at").eq("game_id", gameId).order("joined_at");
    if (error) fail("read guests", error);
    return (data ?? []).map(rowToGuest);
  }

  async markSeen(guest: Guest, now: string) {
    const { error } = await this.db.rpc("mark_seen", {
      gid: guest.gameId, seat: guest.id, digest: guest.tokenHash, at_time: now,
    });
    if (error) fail("record presence", error);
  }

  async requests(gameId: string): Promise<Rejoin[]> {
    const { data, error } = await this.db.from("rejoin_requests").select("*")
      .eq("game_id", gameId).eq("status", "open").order("requested_at");
    if (error) fail("read requests", error);
    return (data ?? []).map(r => ({
      id: r.id, guestId: r.guest_id, tokenHash: r.token_hash, shortCode: r.short_code,
      requestedAt: r.requested_at, approvals: r.approvals,
    }));
  }

  async exitReason(gameId: string, hash: string) {
    const { data, error } = await this.db.from("seat_exits").select("reason")
      .eq("game_id", gameId).eq("token_hash", hash).maybeSingle();
    if (error) fail("read seat exit", error);
    return (data?.reason ?? null) as ExitReason | null;
  }

  async changeSeat(game: Game, change: SeatChange, now: string) {
    const { data, error } = await this.db.rpc("change_seat", {
      gid: game.id, expected_version: game.version, expected_revision: game.seatRevision,
      change, at_time: now,
    });
    if (error) fail("change seat", error);
    return data === true;
  }

  async insertVote(vote: Vote) {
    const { error } = await this.db.from("votes").insert({
      game_id: vote.gameId, guest_id: vote.guestId, suspect_guest_id: vote.suspectGuestId, created_at: vote.createdAt,
    });
    if (error?.code === UNIQUE_VIOLATION) return "duplicate" as const;
    if (error?.code === "P4004") return "closed" as const;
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


  async deleteGamesBefore(before: string) {
    const { error } = await this.db.from("games").delete().lt("created_at", before);
    if (error) fail("delete old games", error);
  }
}
