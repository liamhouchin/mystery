import { z } from "zod";
import { sharesVictimName } from "@/lib/engine/input";
import { isTimeZone, zonedToUtc } from "@/lib/when";
import { buildEventView, cardOf, firstName, usesGuestList, type EventView, type EventViewer, type ManageView } from "./event-view";
import { createGame, parseSetup, type Deps, type ErrorCode, type Result } from "./game";
import { cardFor, castStory, dealSeats, storyById } from "./stories";
import { hashToken, linkToken, newEventCode, newId, newToken, normaliseCode } from "./tokens";
import type { EventSetup, Guest, ListedGuest, PlannedEvent, Rsvp } from "./types";

/**
 * Planning a party ahead. Scheduling stays apart from live game state: no game
 * exists until the host presses Start.
 *
 * A custom party keeps an open reply form, and guests join the game with its
 * code on the night. A ready-made party has a guest list instead: the host
 * types everyone's name and picks the detective, the server fixes the casting,
 * and each guest gets a personal link to their character card. Starting seats
 * everyone in their character and goes straight to the briefs; the card link
 * becomes the guest's seat.
 *
 * The host is whoever holds the host token (the private manage link) or the
 * signed-in account the party is saved to.
 */

const ok = <T>(value: T): Result<T> => ({ ok: true, value });
const err = <T>(error: ErrorCode): Result<T> => ({ ok: false, error });
const nowOf = (d: Deps) => (d.now ? d.now() : new Date());

export const EVENT_LIMITS = { perCreatorPerDay: 10 };
export const MAX_RSVPS = 24;
/** Events are deleted a week after they were due to start, like games a week after creation. */
export const EVENT_TTL_DAYS = 7;
const MAX_AHEAD_DAYS = 365;
const DAY = 86_400_000;

const Details = z.object({
  title: z.string().trim().min(1).max(60),
  date: z.string().max(10),
  time: z.string().max(5),
  timeZone: z.string().max(64),
  venue: z.string().trim().max(120).default(""),
  notes: z.string().trim().max(300).default(""),
});
const CreateBody = Details.extend({
  hostName: z.string().trim().min(1).max(24),
  setup: z.record(z.string(), z.unknown()),
});
const RsvpBody = z.object({
  name: z.string().trim().min(1).max(24).optional(),
  answer: z.enum(["going", "maybe", "no"]),
});
const Name = z.string().trim().min(1).max(24);
const ListBody = z.object({
  /** Everyone but the host, in order. */
  names: z.array(Name).min(3).max(7),
  /** Index into the whole list, where 0 is the host. */
  detective: z.number().int().min(0).max(7),
});
const SwapBody = z.object({ id: z.string().uuid(), name: Name });

function when(d: Deps, details: z.infer<typeof Details>): Result<string> {
  if (!isTimeZone(details.timeZone)) return err("bad_request");
  const startsAt = zonedToUtc(details.date, details.time, details.timeZone);
  if (!startsAt) return err("bad_request");
  const t = Date.parse(startsAt), now = nowOf(d).getTime();
  if (t < now - 3_600_000 || t > now + MAX_AHEAD_DAYS * DAY) return err("bad_request");
  return ok(startsAt);
}

/** Only the choices game setup understands, so nothing else rides along. */
function cleanSetup(body: Record<string, unknown>, hostName: string): Result<EventSetup> {
  const checked = parseSetup({ ...body, hostName });
  if (!checked.ok) return checked;
  const s = checked.value.setup;
  if (checked.value.story) return ok({ storyId: checked.value.story.id, settingId: s.settingId, minutesPerRoom: s.minutesPerRoom });
  const { hostName: _host, ...rest } = s;
  void _host;
  return ok(rest);
}

type Loaded = { event: PlannedEvent; rsvps: Rsvp[]; list: ListedGuest[]; viewer: EventViewer; hash: string | null; mine: ListedGuest | null };

/** The host's seat in the game, and their entry on the guest list. Same on every device. */
const hostSeat = (event: PlannedEvent) => linkToken(event.id, "host");

async function load(d: Deps, code: string, token: string | null, account?: string | null): Promise<Result<Loaded>> {
  const event = await d.store.eventByCode(normaliseCode(code));
  if (!event) return err("not_found");
  const [rsvps, list] = await Promise.all([d.store.rsvps(event.id), d.store.listed(event.id)]);
  const hash = token ? hashToken(token) : null;
  const reply = hash ? rsvps.find(r => r.tokenHash === hash) : undefined;
  const mine = (hash && list.find(r => r.tokenHash === hash && !r.isHost)) || null;
  const host = (hash && hash === event.hostTokenHash) || (!!account && event.hostProfileId === account);
  const viewer: EventViewer = host ? { role: "host" }
    : mine ? { role: "listed", name: mine.name, answer: mine.answer, card: cardOf(event, list, mine) }
    : reply ? { role: "guest", name: reply.name, answer: reply.answer } : { role: "visitor" };
  return ok({ event, rsvps, list, viewer, hash, mine });
}

function manageView(event: PlannedEvent, list: ListedGuest[], hash: string | null, account?: string | null): ManageView {
  const sizes = [4, 5, 6, 7, 8].filter(n => event.setup.storyId && storyById(event.setup.storyId, n));
  const hostRow = list.find(r => r.isHost);
  return {
    list: list.map(r => ({
      id: r.id, name: r.name, answer: r.isHost ? "going" : r.answer, isHost: r.isHost, isDetective: r.isDetective,
      character: cardFor(event.setup.storyId ?? "", list.length, r.seat)?.surname ?? "",
      link: r.isHost ? null : linkToken(event.id, r.id, r.rev),
    })),
    card: hostRow ? cardOf(event, list, hostRow) : null,
    sizes,
    hasLink: hash === event.hostTokenHash,
    saved: account ? event.hostProfileId === account : null,
  };
}

function viewOf(l: Loaded, account?: string | null): EventView {
  const { event, rsvps, list, viewer, hash } = l;
  return buildEventView(event, rsvps, viewer, list, viewer.role === "host" ? manageView(event, list, hash, account) : undefined);
}

export async function createEvent(d: Deps, body: unknown, creatorKey: string, account?: string | null): Promise<Result<{ code: string; token: string }>> {
  const parsed = CreateBody.safeParse(body);
  if (!parsed.success) return err("bad_request");
  const b = parsed.data;
  const setup = cleanSetup(b.setup, b.hostName);
  if (!setup.ok) return setup;
  const startsAt = when(d, b);
  if (!startsAt.ok) return startsAt;
  const now = nowOf(d);
  await d.store.deleteEventsBefore(new Date(now.getTime() - EVENT_TTL_DAYS * DAY).toISOString());

  const token = newToken();
  const event: PlannedEvent = {
    id: newId(), code: newEventCode(), hostTokenHash: hashToken(token), hostName: b.hostName,
    title: b.title, startsAt: startsAt.value, timeZone: b.timeZone, venue: b.venue, notes: b.notes,
    setup: setup.value, status: "planned", gameId: null, gameCode: null, version: 0,
    creatorKey, createdAt: now.toISOString(), hostProfileId: account ?? null,
  };
  for (let i = 0; ; i++) {
    try {
      if (!await d.store.insertEvent(event, EVENT_LIMITS)) return err("rate_limited");
      break;
    } catch (e) {
      if (i >= 4) throw e;
      event.code = newEventCode();
    }
  }
  return ok({ code: event.code, token });
}

export async function eventView(d: Deps, code: string, token: string | null, account?: string | null): Promise<Result<EventView>> {
  const l = await load(d, code, token, account);
  if (!l.ok) return l;
  return ok(viewOf(l.value, account));
}

async function asHost(d: Deps, code: string, token: string | null, account?: string | null) {
  const l = await load(d, code, token, account);
  if (!l.ok) return l;
  if (l.value.viewer.role !== "host") return err<Loaded>(token || account ? "not_yours" : "unauthorised");
  if (l.value.event.status === "cancelled") return err<Loaded>("cancelled");
  if (l.value.event.gameCode) return err<Loaded>("started");
  return l;
}

export async function editEvent(d: Deps, code: string, token: string | null, body: unknown, account?: string | null): Promise<Result<EventView>> {
  const parsed = Details.safeParse(body);
  if (!parsed.success) return err("bad_request");
  const startsAt = when(d, parsed.data);
  if (!startsAt.ok) return startsAt;
  const { title, timeZone, venue, notes } = parsed.data;
  for (let i = 0; i < 5; i++) {
    const l = await asHost(d, code, token, account);
    if (!l.ok) return l;
    if (await d.store.updateEvent(l.value.event.id, l.value.event.version, { title, timeZone, venue, notes, startsAt: startsAt.value })) {
      return eventView(d, code, token, account);
    }
  }
  return err("busy");
}

export async function cancelEvent(d: Deps, code: string, token: string | null, account?: string | null): Promise<Result<EventView>> {
  for (let i = 0; i < 5; i++) {
    const l = await asHost(d, code, token, account);
    if (!l.ok) return l;
    if (await d.store.updateEvent(l.value.event.id, l.value.event.version, { status: "cancelled" })) return eventView(d, code, token, account);
  }
  return err("busy");
}

/** Checks a name for the guest list the way the game checks a name at the door. */
function listName(event: PlannedEvent, name: string): ErrorCode | null {
  const victim = storyById(event.setup.storyId ?? "")?.victim.name ?? "";
  return sharesVictimName(name, victim) ? "victim_name" : null;
}

/**
 * The host makes (or remakes) the guest list for a ready-made party: everyone's
 * name, the host first, and the detective. The casting is fixed here and kept
 * on the server. Remaking the list gives everyone a new link.
 */
export async function makeList(d: Deps, code: string, token: string | null, body: unknown, account?: string | null): Promise<Result<EventView>> {
  const parsed = ListBody.safeParse(body);
  if (!parsed.success) return err("bad_request");
  for (let i = 0; i < 5; i++) {
    const l = await asHost(d, code, token, account);
    if (!l.ok) return l;
    const { event } = l.value;
    if (!usesGuestList(event)) return err("bad_request");
    const names = [event.hostName, ...parsed.data.names];
    if (parsed.data.detective >= names.length) return err("bad_request");
    if (new Set(names.map(n => n.toLowerCase())).size !== names.length) return err("name_taken");
    for (const n of parsed.data.names) {
      const problem = listName(event, n);
      if (problem) return err(problem);
    }
    const ids = names.map(() => newId());
    const seats = dealSeats(event.setup.storyId!, ids, ids[parsed.data.detective]!);
    if (!seats) return err("bad_request");
    const seatOf = new Map([...seats].map(([seat, id]) => [id, seat]));
    const at = nowOf(d).toISOString();
    const rows: ListedGuest[] = names.map((name, position) => ({
      id: ids[position]!, eventId: event.id, position, name, seat: seatOf.get(ids[position]!)!,
      isHost: position === 0, isDetective: position === parsed.data.detective, rev: 0,
      tokenHash: hashToken(position === 0 ? hostSeat(event) : linkToken(event.id, ids[position]!, 0)),
      answer: position === 0 ? "going" : "pending", updatedAt: at,
    }));
    if (await d.store.replaceList(event.id, event.version, rows)) return eventView(d, code, token, account);
  }
  return err("busy");
}

/** Someone can't come: their card goes to someone else, with a new link. The old link stops working. */
export async function swapGuest(d: Deps, code: string, token: string | null, body: unknown, account?: string | null): Promise<Result<EventView>> {
  const parsed = SwapBody.safeParse(body);
  if (!parsed.success) return err("bad_request");
  for (let i = 0; i < 5; i++) {
    const l = await asHost(d, code, token, account);
    if (!l.ok) return l;
    const { event, list } = l.value;
    const row = list.find(r => r.id === parsed.data.id);
    if (!row || row.isHost) return err("bad_request");
    const problem = listName(event, parsed.data.name);
    if (problem) return err(problem);
    const fresh = hashToken(linkToken(event.id, row.id, row.rev + 1));
    const swapped = await d.store.swapListed(event.id, row.id, row.rev, parsed.data.name, fresh, nowOf(d).toISOString());
    if (swapped === "ok") return eventView(d, code, token, account);
    if (swapped === "duplicate") return err("name_taken");
    if (swapped === "closed") return err("started");
  }
  return err("busy");
}

/** Saves the party to the signed-in host's account, so they can manage it from any device. */
export async function saveToAccount(d: Deps, code: string, token: string | null, account: string | null | undefined): Promise<Result<EventView>> {
  if (!account) return err("sign_in");
  const l = await load(d, code, token, account);
  if (!l.ok) return l;
  if (l.value.viewer.role !== "host") return err(token ? "not_yours" : "unauthorised");
  if (!await d.store.attachEventProfile(l.value.event.id, account)) return err("not_yours");
  return eventView(d, code, token, account);
}

/**
 * A guest's reply. On the open form the same token changes it later and a new
 * one adds a reply. On a guest list only listed guests reply, from their card
 * link, with "I'm in" or "Can't make it".
 */
export async function rsvp(d: Deps, code: string, token: string | null, body: unknown): Promise<Result<{ token: string; view: EventView }>> {
  const parsed = RsvpBody.safeParse(body);
  if (!parsed.success) return err("bad_request");
  const l = await load(d, code, token);
  if (!l.ok) return l;
  const { event, viewer, hash } = l.value;
  if (event.status === "cancelled") return err("cancelled");
  if (event.gameCode) return err("started");
  if (viewer.role === "host") return err("not_yours");
  const at = nowOf(d).toISOString();
  if (usesGuestList(event)) {
    if (viewer.role !== "listed" || !token || !hash) return err("invite_only");
    if (parsed.data.answer === "maybe") return err("bad_request");
    if (!await d.store.answerListed(event.id, hash, parsed.data.answer, at)) return err("busy");
    return ok({ token, view: must(await eventView(d, code, token)) });
  }
  if (viewer.role === "guest" && token && hash) {
    if (!await d.store.updateRsvp(event.id, hash, parsed.data.answer, at)) return err("busy");
    return ok({ token, view: must(await eventView(d, code, token)) });
  }
  const name = firstName(parsed.data.name ?? "");
  if (!name) return err("bad_request");
  const fresh = newToken();
  const inserted = await d.store.insertRsvp({
    id: newId(), eventId: event.id, name, answer: parsed.data.answer, tokenHash: hashToken(fresh), createdAt: at, updatedAt: at,
  }, MAX_RSVPS);
  if (inserted === "duplicate") return err("rsvp_taken");
  if (inserted === "full") return err("full");
  if (inserted === "closed") return err("started");
  return ok({ token: fresh, view: must(await eventView(d, code, fresh)) });
}

function must<T>(r: Result<T>): T {
  if (!r.ok) throw new Error("Event disappeared");
  return r.value;
}

/**
 * Opens the game for a planned party, or returns the one already open. Safe
 * under double taps and two devices: the event links a game once, and a game
 * that loses the race is deleted. The host's seat token is derived from the
 * event, so every winner and loser hands back the same seat.
 *
 * A custom party opens a lobby that guests join with the code. A ready-made
 * party seats everyone on the list in the character fixed for them, with the
 * detective already chosen, and goes straight to the briefs.
 */
export async function startEvent(d: Deps, code: string, token: string | null, creatorKey: string, account?: string | null):
  Promise<Result<{ code: string; token: string }>> {
  const l = await load(d, code, token, account);
  if (!l.ok) return l;
  const { event, viewer, list } = l.value;
  if (viewer.role !== "host") return err(token || account ? "not_yours" : "unauthorised");
  if (event.status === "cancelled") return err("cancelled");
  const seat = hostSeat(event);
  if (event.gameCode) return event.gameId ? ok({ code: event.gameCode, token: seat }) : err("started");
  if (usesGuestList(event)) {
    if (list.length < 4) return err("no_list");
    if (list.some(r => r.answer === "no")) return err("someone_out");
  }
  const created = await createGame(d, { ...event.setup, hostName: event.hostName }, creatorKey, account ?? undefined, seat);
  if (!created.ok) return created;
  if (usesGuestList(event)) {
    let seated: Result<true>;
    try {
      seated = await seatGuestList(d, created.value, list);
    } catch (e) {
      await d.store.deleteGame(created.value.gameId);
      throw e;
    }
    if (!seated.ok) {
      await d.store.deleteGame(created.value.gameId);
      return seated;
    }
  }
  const winner = await d.store.linkEventGame(event.id, created.value.gameId, created.value.code);
  if (winner !== created.value.code) await d.store.deleteGame(created.value.gameId);
  if (!winner) return err("cancelled");
  return ok({ code: winner, token: seat });
}

/**
 * Seats every listed guest with their card link as their seat token, casts the
 * case with the casting fixed when the list was made, and opens the briefs.
 */
async function seatGuestList(d: Deps, created: { code: string; gameId: string }, list: ListedGuest[]): Promise<Result<true>> {
  const now = nowOf(d).getTime();
  for (const row of list.filter(r => !r.isHost)) {
    // Joined in list order, after the host.
    const at = new Date(now + row.position).toISOString();
    const inserted = await d.store.insertGuest({ id: newId(), gameId: created.gameId, name: row.name, tokenHash: row.tokenHash, joinedAt: at, lastSeenAt: at });
    if (inserted !== "ok") return err(inserted === "duplicate" ? "name_taken" : "busy");
  }
  const game = await d.store.gameByCode(created.code);
  if (!game) return err("busy");
  const guests = await d.store.guests(game.id);
  const idOf = (row: ListedGuest) => row.isHost ? game.hostGuestId : guests.find(g => g.tokenHash === row.tokenHash)?.id;
  const fixed = new Map(list.map(r => [r.seat, idOf(r) ?? ""]));
  const detective = guests.find(g => g.id === idOf(list.find(r => r.isDetective)!)) as Guest | undefined;
  if (!detective) return err("bad_request");
  const cast = castStory(game.config, guests, detective, fixed);
  if (!cast) return err("bad_request");
  const opened = await d.store.updateGame(game.id, game.version, { ...cast, detectiveGuestId: detective.id, stage: "briefs" });
  return opened ? ok(true) : err("busy");
}
