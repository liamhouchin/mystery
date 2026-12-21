import { HostingDenied } from "./hosting";
import type { Appearance } from "@/lib/appearance";
import type { Game, GamePatch, Guest, ExitReason, Rejoin, SeatChange, Store, Vote } from "./types";

const copy = <T>(x: T): T => structuredClone(x);

/** In-memory store with the same rules as the database. For tests and local play. */
export class MemoryStore implements Store {
  games = new Map<string, Game>();
  guestRows = new Map<string, Guest>();
  private open = new Map<string, Rejoin>();
  private exits = new Map<string, Map<string, ExitReason>>();
  voteRows: Vote[] = [];

  private writtenLimit = 50;
  private starts = new Map<string, string>();

  async insertGame(game: Game, limits: Parameters<Store["insertGame"]>[1]) {
    const since = new Date(Date.parse(game.createdAt) - 86_400_000).toISOString();
    const recent = [...this.games.values()].filter(g => g.createdAt >= since);
    if (process.env.ENFORCE_PASSES === "true") throw new HostingDenied("sign_in");
    this.writtenLimit = limits.perDay;
    if (!game.config.storyId && recent.filter(g => !g.config.storyId && g.creatorKey === game.creatorKey)
      .length >= limits.perCreatorPerDay) return false;
    if (recent.some(g => g.code === game.code)) throw new Error("duplicate code");
    this.games.set(game.id, copy(game));
    return true;
  }

  async gameByCode(code: string) {
    const g = [...this.games.values()].find((x) => x.code === code);
    return g ? copy(g) : null;
  }

  async updateGame(id: string, expectedVersion: number, patch: GamePatch) {
    const g = this.games.get(id);
    if (!g || g.version !== expectedVersion) return null;
    if (patch.stage === "generating" && !this.starts.has(id)) {
      const day = patch.gen!.startedAt!.slice(0, 10);
      if ([...this.starts.values()].filter(d => d === day).length >= this.writtenLimit) throw new HostingDenied("rate_limited");
      this.starts.set(id, day);
    }
    const next = { ...g, ...copy(patch), version: g.version + 1 };
    this.games.set(id, next);
    return copy(next);
  }

  async insertGuest(guest: Guest) {
    const game = this.games.get(guest.gameId);
    if (game?.stage !== "lobby") return "started" as const;
    if ([...this.guestRows.values()].filter(g => g.gameId === game.id).length >= 8) return "full" as const;
    const clash = [...this.guestRows.values()].some(
      (x) => x.gameId === guest.gameId && x.name.toLowerCase() === guest.name.toLowerCase(),
    );
    if (clash) return "duplicate" as const;
    this.guestRows.set(guest.id, copy(guest));
    game.version++;
    return "ok" as const;
  }

  private photos = new Map<string, string>();

  async saveAppearance(game: Game, viewer: Guest, look: Appearance, photo: string | null) {
    const current = this.games.get(game.id);
    if (current?.stage !== "lobby" || current.version !== game.version ||
        this.guestRows.get(viewer.id)?.tokenHash !== viewer.tokenHash) return false;
    if (photo) this.photos.set(viewer.id, photo);
    if (!look.selfieId) this.photos.delete(viewer.id);
    current.config.appearances = { ...current.config.appearances, [viewer.id]: copy(look) };
    current.version++;
    return true;
  }

  async readSelfie(gameId: string, guestId: string, selfieId: string) {
    if (this.games.get(gameId)?.config.appearances?.[guestId]?.selfieId !== selfieId) return null;
    return this.photos.get(guestId) ?? null;
  }

  async guests(gameId: string) {
    return [...this.guestRows.values()]
      .filter((x) => x.gameId === gameId)
      .sort((a, b) => a.joinedAt.localeCompare(b.joinedAt))
      .map(copy);
  }

  async markSeen(guest: Guest, now: string) {
    const row = this.guestRows.get(guest.id);
    if (row?.tokenHash !== guest.tokenHash || Date.parse(now) - Date.parse(row.lastSeenAt) < 15_000) return;
    row.lastSeenAt = now;
    this.games.get(row.gameId)!.seatRevision++;
  }

  async requests(gameId: string) {
    return [...this.open.values()].filter(r => this.guestRows.get(r.guestId)?.gameId === gameId).map(copy);
  }

  async exitReason(gameId: string, hash: string) {
    return this.exits.get(gameId)?.get(hash) ?? null;
  }

  async changeSeat(game: Game, change: SeatChange, now: string) {
    const current = this.games.get(game.id);
    if (!current || current.version !== game.version || current.seatRevision !== game.seatRevision) return false;
    const guest = this.guestRows.get(change.kind === "remove" ? change.guestId : change.request.guestId);
    if (guest?.gameId !== game.id) return false;
    current.seatRevision++;
    for (const r of this.open.values()) {
      if (r.guestId === guest.id && Date.parse(now) - Date.parse(r.requestedAt) >= 300_000) this.open.delete(r.id);
    }
    if (change.kind === "request" || (change.kind === "answer" && change.status === "open")) {
      this.open.set(change.request.id, copy(change.request));
    } else if (change.kind === "answer" && change.status === "refused") {
      this.open.delete(change.request.id);
    } else {
      for (const r of this.open.values()) if (r.guestId === guest.id) this.open.delete(r.id);
      const exits = this.exits.get(game.id) ?? new Map<string, ExitReason>();
      exits.set(guest.tokenHash, change.kind === "remove" ? "removed" : "replaced");
      this.exits.set(game.id, exits);
      if (change.kind === "remove") {
        this.photos.delete(guest.id);
        this.guestRows.delete(guest.id);
        delete current.config.appearances?.[guest.id];
        if (current.detectiveGuestId === guest.id) current.detectiveGuestId = null;
        current.version++;
      } else {
        guest.tokenHash = change.request.tokenHash;
        guest.lastSeenAt = now;
      }
    }
    return true;
  }

  async insertVote(vote: Vote) {
    if (this.games.get(vote.gameId)?.stage !== "voting") return "closed" as const;
    if (this.voteRows.some((v) => v.gameId === vote.gameId && v.guestId === vote.guestId)) return "duplicate" as const;
    this.voteRows.push(copy(vote));
    return "ok" as const;
  }

  async votes(gameId: string) {
    return this.voteRows.filter((v) => v.gameId === gameId).map(copy);
  }


  async deleteGamesBefore(before: string) {
    for (const g of [...this.games.values()]) {
      if (g.createdAt < before) {
        this.games.delete(g.id);
        this.starts.delete(g.id);
        this.exits.delete(g.id);
        for (const r of await this.requests(g.id)) this.open.delete(r.id);
        for (const x of [...this.guestRows.values()]) if (x.gameId === g.id) {
          this.photos.delete(x.id);
          this.guestRows.delete(x.id);
        }
        this.voteRows = this.voteRows.filter((v) => v.gameId !== g.id);
      }
    }
  }
}
