import type { Game, GamePatch, Generation, Guest, GuestPatch, Store, Vote } from "./types";

const copy = <T>(x: T): T => structuredClone(x);

/** In-memory store with the same rules as the database. For tests and local play. */
export class MemoryStore implements Store {
  games = new Map<string, Game>();
  guestRows = new Map<string, Guest>();
  voteRows: Vote[] = [];
  generationRows: Generation[] = [];

  async insertGame(game: Game) {
    if ([...this.games.values()].some((g) => g.code === game.code)) throw new Error("duplicate code");
    this.games.set(game.id, copy(game));
  }

  async gameByCode(code: string) {
    const g = [...this.games.values()].find((x) => x.code === code);
    return g ? copy(g) : null;
  }

  async updateGame(id: string, expectedVersion: number, patch: GamePatch) {
    const g = this.games.get(id);
    if (!g || g.version !== expectedVersion) return null;
    const next = { ...g, ...copy(patch), version: g.version + 1 };
    this.games.set(id, next);
    return copy(next);
  }

  async insertGuest(guest: Guest) {
    const clash = [...this.guestRows.values()].some(
      (x) => x.gameId === guest.gameId && x.name.toLowerCase() === guest.name.toLowerCase(),
    );
    if (clash) return "duplicate" as const;
    this.guestRows.set(guest.id, copy(guest));
    return "ok" as const;
  }

  async guests(gameId: string) {
    return [...this.guestRows.values()]
      .filter((x) => x.gameId === gameId)
      .sort((a, b) => a.joinedAt.localeCompare(b.joinedAt))
      .map(copy);
  }

  async updateGuest(id: string, patch: GuestPatch) {
    const g = this.guestRows.get(id);
    if (g) this.guestRows.set(id, { ...g, ...patch });
  }

  async deleteGuest(id: string) {
    this.guestRows.delete(id);
  }

  async insertVote(vote: Vote) {
    if (this.voteRows.some((v) => v.gameId === vote.gameId && v.guestId === vote.guestId)) return "duplicate" as const;
    this.voteRows.push(copy(vote));
    return "ok" as const;
  }

  async votes(gameId: string) {
    return this.voteRows.filter((v) => v.gameId === gameId).map(copy);
  }

  async saveGeneration(gen: Generation) {
    this.generationRows = this.generationRows.filter((r) => !(r.gameId === gen.gameId && r.run === gen.run));
    this.generationRows.push(copy(gen));
  }

  async generation(gameId: string, run: number) {
    const r = this.generationRows.find((x) => x.gameId === gameId && x.run === run);
    return r ? copy(r) : null;
  }

  async countGamesSince(since: string, creatorKey?: string) {
    return [...this.games.values()].filter(
      (g) => g.createdAt >= since && (creatorKey === undefined || g.creatorKey === creatorKey),
    ).length;
  }

  async deleteGamesBefore(before: string) {
    for (const g of [...this.games.values()]) {
      if (g.createdAt < before) {
        this.games.delete(g.id);
        for (const x of [...this.guestRows.values()]) if (x.gameId === g.id) this.guestRows.delete(x.id);
        this.voteRows = this.voteRows.filter((v) => v.gameId !== g.id);
        this.generationRows = this.generationRows.filter((r) => r.gameId !== g.id);
      }
    }
  }
}
