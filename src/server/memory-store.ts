import { HostingDenied } from "./hosting";
import { FREE_CASE_ID, WINDOW_DAYS, WRITTEN_PER_WINDOW, enforcing } from "./tiers";
import type { Appearance } from "@/lib/appearance";
import type { EventPatch, Game, GamePatch, Guest, ExitReason, ListAnswer, ListedGuest, PlannedEvent, Rejoin, Rsvp, RsvpAnswer, SeatChange, Store, Vote } from "./types";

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
  private begun = new Set<string>();
  /** Accounts, for tests and local play. Same rules as host_access in 0010_tiers.sql. */
  profiles = new Map<string, { admin?: boolean; freeUsed?: boolean; passEndsAt?: number }>();
  private hosts = new Map<string, string>();
  private weekly: { account: string; at: number }[] = [];

  /** Throws HostingDenied. Returns the account to charge for a free case, if any. */
  private access(account: string | undefined, story: string | undefined, limit: number, at = Date.now()) {
    const profile = account ? this.profiles.get(account) : undefined;
    const day = new Date(at).toISOString().slice(0, 10);
    if (!story && [...this.starts.values()].filter(d => d === day).length >= limit) throw new HostingDenied("rate_limited");
    if (profile?.admin) return "admin" as const;
    if (!enforcing()) return "open" as const;
    if (!profile) {
      if (story === FREE_CASE_ID) return "open" as const;
      throw new HostingDenied("sign_in");
    }
    if ((profile.passEndsAt ?? 0) > at) {
      const used = this.weekly.filter(w => w.account === account && w.at > at - WINDOW_DAYS * 86_400_000).length;
      if (!story && used >= WRITTEN_PER_WINDOW) throw new HostingDenied("weekly_limit");
      return "pass" as const;
    }
    if (story === FREE_CASE_ID && !profile.freeUsed) return "free" as const;
    throw new HostingDenied("pass_required");
  }

  async insertGame(game: Game, limits: Parameters<Store["insertGame"]>[1], account?: string) {
    const since = new Date(Date.parse(game.createdAt) - 86_400_000).toISOString();
    const recent = [...this.games.values()].filter(g => g.createdAt >= since);
    this.writtenLimit = limits.perDay;
    this.access(account, game.config.storyId, limits.perDay);
    if (account) this.hosts.set(game.id, account);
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
    const host = this.hosts.get(id);
    const begins = (patch.stage === "generating" && !this.starts.has(id)) ||
      (patch.stage === "briefs" && !patch.gen && !this.begun.has(id));
    if (begins) {
      const at = patch.gen?.startedAt ? Date.parse(patch.gen.startedAt) : Date.now();
      const access = this.access(host, g.config.storyId, this.writtenLimit, at);
      if (access === "free") this.profiles.get(host!)!.freeUsed = true;
      this.begun.add(id);
      if (patch.stage === "generating") {
        this.starts.set(id, patch.gen!.startedAt!.slice(0, 10));
        if (host) this.weekly.push({ account: host, at });
      }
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
        for (const e of this.events.values()) if (e.gameId === g.id) e.gameId = null;
      }
    }
  }

  // Planned events -----------------------------------------------------------
  events = new Map<string, PlannedEvent>();
  rsvpRows = new Map<string, Rsvp>();

  async insertEvent(event: PlannedEvent, limits: { perCreatorPerDay: number }) {
    const since = new Date(Date.parse(event.createdAt) - 86_400_000).toISOString();
    const recent = [...this.events.values()].filter(e => e.creatorKey === event.creatorKey && e.createdAt >= since);
    if (recent.length >= limits.perCreatorPerDay) return false;
    if ([...this.events.values()].some(e => e.code === event.code)) throw new Error("duplicate code");
    this.events.set(event.id, copy(event));
    return true;
  }

  async eventByCode(code: string) {
    const e = [...this.events.values()].find(x => x.code === code);
    return e ? copy(e) : null;
  }

  async updateEvent(id: string, expectedVersion: number, patch: EventPatch) {
    const e = this.events.get(id);
    if (!e || e.version !== expectedVersion || e.gameCode) return null;
    const next = { ...e, ...copy(patch), version: e.version + 1 };
    this.events.set(id, next);
    return copy(next);
  }

  async linkEventGame(id: string, gameId: string, gameCode: string) {
    const e = this.events.get(id);
    if (!e || e.status !== "planned") return null;
    if (!e.gameCode) Object.assign(e, { gameId, gameCode, version: e.version + 1 });
    return e.gameCode;
  }

  async rsvps(eventId: string) {
    return [...this.rsvpRows.values()].filter(r => r.eventId === eventId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map(copy);
  }

  async insertRsvp(rsvp: Rsvp, limit: number) {
    const e = this.events.get(rsvp.eventId);
    if (!e || e.status !== "planned" || e.gameCode) return "closed" as const;
    const rows = [...this.rsvpRows.values()].filter(r => r.eventId === rsvp.eventId);
    if (rows.some(r => r.name.toLowerCase() === rsvp.name.toLowerCase())) return "duplicate" as const;
    if (rows.length >= limit) return "full" as const;
    this.rsvpRows.set(rsvp.id, copy(rsvp));
    return "ok" as const;
  }

  async updateRsvp(eventId: string, tokenHash: string, answer: RsvpAnswer, at: string) {
    const r = [...this.rsvpRows.values()].find(x => x.eventId === eventId && x.tokenHash === tokenHash);
    if (!r) return false;
    Object.assign(r, { answer, updatedAt: at });
    return true;
  }

  async deleteEventsBefore(before: string) {
    for (const e of [...this.events.values()]) {
      if (e.startsAt >= before) continue;
      this.events.delete(e.id);
      for (const r of [...this.rsvpRows.values()]) if (r.eventId === e.id) this.rsvpRows.delete(r.id);
      for (const r of [...this.listRows.values()]) if (r.eventId === e.id) this.listRows.delete(r.id);
    }
  }

  async deleteGame(id: string) {
    this.games.delete(id);
    this.starts.delete(id);
    for (const x of [...this.guestRows.values()]) if (x.gameId === id) this.guestRows.delete(x.id);
  }

  // Guest lists ---------------------------------------------------------------
  listRows = new Map<string, ListedGuest>();

  private open_(eventId: string) {
    const e = this.events.get(eventId);
    return e && e.status === "planned" && !e.gameCode ? e : null;
  }

  async listed(eventId: string) {
    return [...this.listRows.values()].filter(r => r.eventId === eventId).sort((a, b) => a.position - b.position).map(copy);
  }

  async replaceList(eventId: string, expectedVersion: number, rows: ListedGuest[]) {
    const e = this.open_(eventId);
    if (!e || e.version !== expectedVersion) return false;
    const names = new Set(rows.map(r => r.name.toLowerCase()));
    if (names.size !== rows.length) return false;
    for (const r of [...this.listRows.values()]) if (r.eventId === eventId) this.listRows.delete(r.id);
    for (const r of rows) this.listRows.set(r.id, copy(r));
    e.version++;
    return true;
  }

  async swapListed(eventId: string, id: string, expectedRev: number, name: string, tokenHash: string, at: string) {
    if (!this.open_(eventId)) return "closed" as const;
    const row = this.listRows.get(id);
    if (!row || row.eventId !== eventId || row.isHost || row.rev !== expectedRev) return "stale" as const;
    const clash = [...this.listRows.values()].some(r => r.eventId === eventId && r.id !== id && r.name.toLowerCase() === name.toLowerCase());
    if (clash) return "duplicate" as const;
    Object.assign(row, { name, tokenHash, rev: row.rev + 1, answer: "pending", updatedAt: at });
    return "ok" as const;
  }

  async answerListed(eventId: string, tokenHash: string, answer: ListAnswer, at: string) {
    if (!this.open_(eventId)) return false;
    const row = [...this.listRows.values()].find(r => r.eventId === eventId && r.tokenHash === tokenHash && !r.isHost);
    if (!row) return false;
    Object.assign(row, { answer, updatedAt: at });
    return true;
  }

  async attachEventProfile(eventId: string, profileId: string) {
    const e = this.events.get(eventId);
    if (!e || (e.hostProfileId && e.hostProfileId !== profileId)) return false;
    e.hostProfileId = profileId;
    return true;
  }
}
