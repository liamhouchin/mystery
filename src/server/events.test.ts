import { describe, expect, it } from "vitest";
import { differentClock, formatWhen, localParts, zonedToUtc } from "@/lib/when";
import * as game from "./game";
import * as events from "./events";
import { calendarFile } from "./ics";
import { MemoryStore } from "./memory-store";
import { hashToken } from "./tokens";

function setup() {
  const store = new MemoryStore();
  let clock = new Date("2026-12-21T18:00:00Z");
  const d: game.Deps = { store, now: () => clock, limits: { perCreatorPerDay: 5, perDay: 50 } };
  return { store, d, tick: (ms: number) => { clock = new Date(clock.getTime() + ms); } };
}

const must = <T>(r: game.Result<T>): T => {
  if (!r.ok) throw new Error(`expected ok, got ${r.error}`);
  return r.value;
};

const CUSTOM = {
  settingId: "manor", victimName: "Vincent Secretvictim", victimTie: "Our host every winter",
  mood: "dry_serious", roomCount: 4, minutesPerRoom: 10,
};
const details = {
  title: "Liam’s birthday mystery", date: "2026-12-27", time: "19:30", timeZone: "America/New_York",
  venue: "12 Elm Street, Flat 3", notes: "Dress up, 1920s.",
};

async function planned(d: game.Deps, extra: Record<string, unknown> = {}) {
  return must(await events.createEvent(d, { ...details, hostName: "Liam Houchin", setup: CUSTOM, ...extra }, "ip-1"));
}

describe("planning an event", () => {
  it("creates an event the host can see and a visitor can read", async () => {
    const { d, store } = setup();
    const { code, token } = await planned(d);
    expect(code).toMatch(/^[A-Z2-9]{8}$/);
    const stored = [...store.events.values()][0]!;
    expect(stored.hostTokenHash).toBe(hashToken(token));
    expect(stored.startsAt).toBe("2026-12-28T00:30:00.000Z");
    expect(must(await events.eventView(d, code, token)).you).toEqual({ role: "host" });
    const pub = must(await events.eventView(d, code, null));
    expect(pub.you).toEqual({ role: "visitor" });
    expect(pub).toMatchObject({ host: "Liam", title: details.title, status: "planned", game: null, premise: { title: "Country manor" } });
  });

  it("rejects bad times, unknown zones, a past date and a broken setup", async () => {
    const { d } = setup();
    const base = { ...details, hostName: "Liam", setup: CUSTOM };
    for (const bad of [
      { ...base, timeZone: "Mars/Olympus" }, { ...base, date: "2026-02-31" }, { ...base, time: "25:00" },
      { ...base, date: "2026-12-01" }, { ...base, date: "2028-12-27" }, { ...base, title: "" },
      { ...base, venue: "x".repeat(121) }, { ...base, setup: { ...CUSTOM, roomCount: 9 } },
      { ...base, setup: { ...CUSTOM, storyId: "nope" } },
    ]) expect((await events.createEvent(d, bad, "ip-1")).ok).toBe(false);
    expect(await events.createEvent(d, { ...base, hostName: "Vincent" }, "ip-1")).toEqual({ ok: false, error: "victim_name" });
  });

  it("limits how many events one network creates a day", async () => {
    const { d } = setup();
    for (let i = 0; i < events.EVENT_LIMITS.perCreatorPerDay; i++) await planned(d);
    expect((await events.createEvent(d, { ...details, hostName: "Liam", setup: CUSTOM }, "ip-1"))).toEqual({ ok: false, error: "rate_limited" });
  });

  it("lets only the host edit and cancel, and nothing after cancelling", async () => {
    const { d } = setup();
    const { code, token } = await planned(d);
    const guest = must(await events.rsvp(d, code, null, { name: "Sam", answer: "going" })).token;
    expect(await events.editEvent(d, code, guest, { ...details, title: "Mine now" })).toEqual({ ok: false, error: "not_yours" });
    expect(await events.cancelEvent(d, code, null)).toEqual({ ok: false, error: "unauthorised" });
    const edited = must(await events.editEvent(d, code, token, { ...details, title: "New title", time: "20:00", timeZone: "Europe/London", venue: "" }));
    expect(edited).toMatchObject({ title: "New title", venue: "", timeZone: "Europe/London", startsAt: "2026-12-27T20:00:00.000Z" });
    expect(must(await events.cancelEvent(d, code, token)).status).toBe("cancelled");
    expect(await events.editEvent(d, code, token, details)).toEqual({ ok: false, error: "cancelled" });
    expect(await events.rsvp(d, code, null, { name: "Ana", answer: "going" })).toEqual({ ok: false, error: "cancelled" });
    expect(await events.startEvent(d, code, token, "ip-1")).toEqual({ ok: false, error: "cancelled" });
  });
});

describe("replies", () => {
  it("creates a reply with its own token and changes it with that token", async () => {
    const { d, store } = setup();
    const { code } = await planned(d);
    const first = must(await events.rsvp(d, code, null, { name: "  Sam  Smith ", answer: "maybe" }));
    expect(first.view.you).toEqual({ role: "guest", name: "Sam", answer: "maybe" });
    const again = must(await events.rsvp(d, code, first.token, { answer: "going" }));
    expect(again.token).toBe(first.token);
    expect(again.view.counts).toEqual({ going: 1, maybe: 0, no: 0 });
    expect(store.rsvpRows.size).toBe(1);
    expect([...store.rsvpRows.values()][0]!.name).toBe("Sam");
    expect(await events.rsvp(d, code, null, { name: "sam", answer: "no" })).toEqual({ ok: false, error: "rsvp_taken" });
    expect(await events.rsvp(d, code, null, { name: "Ana", answer: "later" })).toEqual({ ok: false, error: "bad_request" });
    expect(await events.rsvp(d, code, null, { answer: "going" })).toEqual({ ok: false, error: "bad_request" });
  });

  it("caps replies per event and refuses the host", async () => {
    const { d } = setup();
    const { code, token } = await planned(d);
    expect(await events.rsvp(d, code, token, { name: "Liam", answer: "going" })).toEqual({ ok: false, error: "not_yours" });
    for (let i = 0; i < events.MAX_RSVPS; i++) must(await events.rsvp(d, code, null, { name: `G${i}`, answer: "going" }));
    expect(await events.rsvp(d, code, null, { name: "Late", answer: "going" })).toEqual({ ok: false, error: "full" });
  });
});

describe("what a phone sees", () => {
  it("leaks no tokens, surnames, case details or other guests' data", async () => {
    const { d } = setup();
    const { code, token } = await planned(d);
    const sam = must(await events.rsvp(d, code, null, { name: "Sam Smith", answer: "going" }));
    must(await events.rsvp(d, code, null, { name: "Ana Quietname", answer: "no" }));
    const started = must(await events.startEvent(d, code, token, "ip-1"));
    for (const t of [null, sam.token, token]) {
      const json = JSON.stringify(must(await events.eventView(d, code, t)));
      for (const secret of [token, sam.token, hashToken(token), hashToken(sam.token), started.token, "Houchin", "Smith",
        "Quietname", "Secretvictim", "Vincent", "winter", "ip-1", "creator", "Hash", "dry_serious", "\"mystery\"", "setup"]) {
        expect(json).not.toContain(secret);
      }
    }
    const pub = must(await events.eventView(d, code, null));
    expect(pub.rsvps).toEqual([{ name: "Sam", answer: "going" }, { name: "Ana", answer: "no" }]);
    expect(pub.game).toBe(started.code);
  });

  it("shows a ready-made case by title and teaser only", async () => {
    const { d } = setup();
    const { code } = await planned(d, { setup: { storyId: "empty-vintage", settingId: "manor", minutesPerRoom: 10 } });
    const pub = must(await events.eventView(d, code, null));
    expect(pub.premise.ready).toBe(true);
    expect(Object.keys(pub.premise).sort()).toEqual(["ready", "setting", "settingId", "teaser", "title"]);
  });
});

describe("starting the game", () => {
  it("opens one lobby under concurrent starts and returns the same seat", async () => {
    const { d, store } = setup();
    const { code, token } = await planned(d);
    const [a, b] = await Promise.all([events.startEvent(d, code, token, "ip-1"), events.startEvent(d, code, token, "ip-1")]);
    const c = must(await events.startEvent(d, code, token, "ip-1"));
    expect(must(a)).toEqual(must(b));
    expect(c).toEqual(must(a));
    expect(store.games.size).toBe(1);
    const lobby = must(await game.view(d, c.code, c.token));
    expect(lobby.auth).toBe("guest");
    expect(lobby.stage).toBe("lobby");
    must(await game.join(d, c.code, "Sam"));
    expect(must(await events.eventView(d, code, null))).toMatchObject({ status: "started", game: c.code });
    expect(await events.cancelEvent(d, code, token)).toEqual({ ok: false, error: "started" });
    expect(await events.editEvent(d, code, token, details)).toEqual({ ok: false, error: "started" });
    expect(await events.rsvp(d, code, null, { name: "Late", answer: "going" })).toEqual({ ok: false, error: "started" });
  });

  it("only lets the host start", async () => {
    const { d, store } = setup();
    const { code } = await planned(d);
    const sam = must(await events.rsvp(d, code, null, { name: "Sam", answer: "going" })).token;
    expect(await events.startEvent(d, code, sam, "ip-1")).toEqual({ ok: false, error: "not_yours" });
    expect(await events.startEvent(d, code, null, "ip-1")).toEqual({ ok: false, error: "unauthorised" });
    expect(store.games.size).toBe(0);
  });

  it("marks the event ended when its game expires, and drops old events", async () => {
    const { d, tick } = setup();
    const { code, token } = await planned(d);
    must(await events.startEvent(d, code, token, "ip-1"));
    tick(8 * 86_400_000);
    must(await game.createGame(d, { ...CUSTOM, hostName: "Ana" }, "ip-2"));
    expect(must(await events.eventView(d, code, null))).toMatchObject({ status: "ended", game: null });
    expect(await events.startEvent(d, code, token, "ip-1")).toEqual({ ok: false, error: "started" });
    tick(8 * 86_400_000);
    await events.createEvent(d, { ...details, date: "2027-01-10", hostName: "Ana", setup: CUSTOM }, "ip-2");
    expect(await events.eventView(d, code, null)).toEqual({ ok: false, error: "not_found" });
  });
});

describe("time zones", () => {
  it("turns a host's wall clock into one instant, across daylight saving", () => {
    expect(zonedToUtc("2026-12-27", "19:30", "America/New_York")).toBe("2026-12-28T00:30:00.000Z");
    expect(zonedToUtc("2026-07-04", "19:30", "America/New_York")).toBe("2026-07-04T23:30:00.000Z");
    expect(zonedToUtc("2026-12-27", "19:30", "Asia/Kolkata")).toBe("2026-12-27T14:00:00.000Z");
    expect(zonedToUtc("2026-12-27", "19:30", "Nowhere/Else")).toBeNull();
    expect(localParts("2026-12-28T00:30:00.000Z", "America/New_York")).toEqual({ date: "2026-12-27", time: "19:30" });
  });

  it("shows each viewer their own clock", () => {
    const iso = "2026-12-28T00:30:00.000Z";
    expect(formatWhen(iso, "America/New_York", "en-US")).toBe("Sun, Dec 27, 7:30 PM EST");
    expect(formatWhen(iso, "Europe/London", "en-US")).toBe("Mon, Dec 28, 12:30 AM GMT");
    expect(differentClock(iso, "America/New_York", "Europe/London")).toBe(true);
    expect(differentClock(iso, "America/New_York", "America/Toronto")).toBe(false);
  });
});

describe("calendar file", () => {
  it("holds the start in UTC, escapes text and carries no secrets", async () => {
    const { d } = setup();
    const { code, token } = await planned(d);
    const view = must(await events.eventView(d, code, token));
    const ics = calendarFile(view, `https://example.test/e/${code}`, `${code}@example.test`, new Date("2026-12-21T18:00:00Z"));
    expect(ics).toContain("DTSTART:20261228T003000Z");
    expect(ics).toContain("DTEND:20261228T033000Z");
    expect(ics).toContain("LOCATION:12 Elm Street\\, Flat 3");
    expect(ics).not.toContain(token);
    expect(ics.split("\r\n").every(l => Buffer.byteLength(l) <= 75)).toBe(true);
  });
});

it("reserves a scheduled party in one store call with the rolling cap", async () => {
  const { SupabaseStore } = await import("./supabase-store");
  const { d, store } = setup();
  await planned(d);
  const event = [...store.events.values()][0]!;
  const adapter = Object.create(SupabaseStore.prototype);
  const { vi } = await import("vitest");
  const rpc = vi.fn(async () => ({ data: false, error: null }));
  adapter.db = { rpc };
  expect(await adapter.insertEvent(event, events.EVENT_LIMITS)).toBe(false);
  expect(rpc).toHaveBeenCalledWith("reserve_event", {
    creator_limit: 10, candidate: expect.objectContaining({ id: event.id, creator_key: "ip-1" }),
  });
});
