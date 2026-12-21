import { z } from "zod";
import { isTimeZone, zonedToUtc } from "@/lib/when";
import { buildEventView, firstName, type EventView, type EventViewer } from "./event-view";
import { createGame, parseSetup, type Deps, type ErrorCode, type Result } from "./game";
import { hashToken, newEventCode, newId, newToken, normaliseCode, seatTokenFor } from "./tokens";
import type { EventSetup, PlannedEvent, Rsvp } from "./types";

/**
 * Planning a party ahead. Scheduling stays apart from live game state: no game
 * exists until the host presses Start, and then guests join it the usual way.
 *
 * Character cards ahead of time would hook in here (a host action that deals
 * public cards to RSVPs) once that decision is made. Not built.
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

type Loaded = { event: PlannedEvent; rsvps: Rsvp[]; viewer: EventViewer; hash: string | null };

async function load(d: Deps, code: string, token: string | null): Promise<Result<Loaded>> {
  const event = await d.store.eventByCode(normaliseCode(code));
  if (!event) return err("not_found");
  const rsvps = await d.store.rsvps(event.id);
  const hash = token ? hashToken(token) : null;
  const mine = hash ? rsvps.find(r => r.tokenHash === hash) : undefined;
  const viewer: EventViewer = hash && hash === event.hostTokenHash ? { role: "host" }
    : mine ? { role: "guest", name: mine.name, answer: mine.answer } : { role: "visitor" };
  return ok({ event, rsvps, viewer, hash });
}

export async function createEvent(d: Deps, body: unknown, creatorKey: string): Promise<Result<{ code: string; token: string }>> {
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
    creatorKey, createdAt: now.toISOString(),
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

export async function eventView(d: Deps, code: string, token: string | null): Promise<Result<EventView>> {
  const l = await load(d, code, token);
  if (!l.ok) return l;
  return ok(buildEventView(l.value.event, l.value.rsvps, l.value.viewer));
}

async function asHost(d: Deps, code: string, token: string | null) {
  const l = await load(d, code, token);
  if (!l.ok) return l;
  if (l.value.viewer.role !== "host") return err<Loaded>(token ? "not_yours" : "unauthorised");
  if (l.value.event.status === "cancelled") return err<Loaded>("cancelled");
  if (l.value.event.gameCode) return err<Loaded>("started");
  return l;
}

export async function editEvent(d: Deps, code: string, token: string | null, body: unknown): Promise<Result<EventView>> {
  const parsed = Details.safeParse(body);
  if (!parsed.success) return err("bad_request");
  const startsAt = when(d, parsed.data);
  if (!startsAt.ok) return startsAt;
  const { title, timeZone, venue, notes } = parsed.data;
  for (let i = 0; i < 5; i++) {
    const l = await asHost(d, code, token);
    if (!l.ok) return l;
    if (await d.store.updateEvent(l.value.event.id, l.value.event.version, { title, timeZone, venue, notes, startsAt: startsAt.value })) {
      return eventView(d, code, token);
    }
  }
  return err("busy");
}

export async function cancelEvent(d: Deps, code: string, token: string | null): Promise<Result<EventView>> {
  for (let i = 0; i < 5; i++) {
    const l = await asHost(d, code, token);
    if (!l.ok) return l;
    if (await d.store.updateEvent(l.value.event.id, l.value.event.version, { status: "cancelled" })) return eventView(d, code, token);
  }
  return err("busy");
}

/** A guest's reply. The same token changes it later; a new one adds a reply. */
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
 * Opens the game lobby for a planned party, or returns the one already open.
 * Safe under double taps and two devices: the event links a game once, and a
 * lobby that loses the race is deleted. The host's seat token is derived from
 * the event token, so every winner and loser hands back the same seat.
 */
export async function startEvent(d: Deps, code: string, token: string | null, creatorKey: string, account?: string):
  Promise<Result<{ code: string; token: string }>> {
  const l = await load(d, code, token);
  if (!l.ok) return l;
  const { event, viewer } = l.value;
  if (viewer.role !== "host" || !token) return err(token ? "not_yours" : "unauthorised");
  if (event.status === "cancelled") return err("cancelled");
  const seat = seatTokenFor(token);
  if (event.gameCode) return event.gameId ? ok({ code: event.gameCode, token: seat }) : err("started");
  const created = await createGame(d, { ...event.setup, hostName: event.hostName }, creatorKey, account, seat);
  if (!created.ok) return created;
  const winner = await d.store.linkEventGame(event.id, created.value.gameId, created.value.code);
  if (winner !== created.value.code) await d.store.deleteGame(created.value.gameId);
  if (!winner) return err("cancelled");
  return ok({ code: winner, token: seat });
}
