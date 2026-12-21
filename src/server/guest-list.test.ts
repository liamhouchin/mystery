import { describe, expect, it } from "vitest";
import * as game from "./game";
import * as events from "./events";
import { MemoryStore } from "./memory-store";
import { storyById } from "./stories";
import { hashToken } from "./tokens";
import type { EventView } from "./event-view";

function setup() {
  const store = new MemoryStore();
  const clock = new Date("2026-12-21T18:00:00Z");
  const d: game.Deps = { store, now: () => clock, limits: { perCreatorPerDay: 5, perDay: 50 } };
  return { store, d };
}

const must = <T>(r: game.Result<T>): T => {
  if (!r.ok) throw new Error(`expected ok, got ${r.error}`);
  return r.value;
};

const READY = { storyId: "empty-vintage", settingId: "manor", minutesPerRoom: 10 };
const details = { title: "Murder at Liam’s", date: "2026-12-27", time: "19:30", timeZone: "Europe/London", venue: "", notes: "" };
const GUESTS = ["Sam Smith", "Ana", "Jo", "Kit", "Mo"];

async function party(d: game.Deps, opts: { names?: string[]; detective?: number; account?: string } = {}) {
  const { code, token } = must(await events.createEvent(d, { ...details, hostName: "Liam Houchin", setup: READY }, "ip-1", opts.account));
  const view = must(await events.makeList(d, code, token, { names: opts.names ?? GUESTS, detective: opts.detective ?? 2 }));
  return { code, token, view };
}

const linkOf = (view: EventView, name: string) => view.manage!.list.find(r => r.name === name)!.link!;

describe("guest lists for ready-made parties", () => {
  it("fixes the casting when the list is made and uses it, unshuffled, at the start", async () => {
    const { d, store } = setup();
    const { code, token, view } = await party(d);
    expect(view.manage!.list.map(r => r.name)).toEqual(["Liam Houchin", ...GUESTS]);
    expect(view.manage!.list.find(r => r.isDetective)!.name).toBe("Ana");
    const rows = [...store.listRows.values()];
    const file = storyById("empty-vintage", 6)!;
    const kinds = new Map(file.mystery.characters.map(c => [c.guest, c.kind]));
    expect(kinds.get(rows.find(r => r.isDetective)!.seat)).toBe("detective");
    expect(new Set(rows.map(r => r.seat)).size).toBe(6);

    const started = must(await events.startEvent(d, code, token, "ip-1"));
    const g = [...store.games.values()][0]!;
    expect(g.stage).toBe("briefs");
    const guests = await store.guests(g.id);
    expect(guests.map(x => x.name)).toEqual(["Liam Houchin", ...GUESTS]);
    for (const row of rows) {
      const surname = file.cards.find(c => c.guest === row.seat)!.surname;
      expect(g.mystery!.characters.find(c => c.guest === row.name)!.surname).toBe(surname);
    }
    const culprit = rows.find(r => r.seat === file.mystery.solution.murderer)!;
    expect(guests.find(x => x.id === g.murdererGuestId)!.name).toBe(culprit.name);
    expect(guests.find(x => x.id === g.detectiveGuestId)!.name).toBe("Ana");
    expect(must(await game.view(d, started.code, started.token))).toMatchObject({ auth: "guest", stage: "briefs", you: { isHost: true } });
  });

  it("checks the list: sizes the case covers, unique names, never the victim's name, a real detective", async () => {
    const { d } = setup();
    const { code, token } = must(await events.createEvent(d, { ...details, hostName: "Liam", setup: READY }, "ip-1"));
    for (const bad of [
      { names: ["A", "B"], detective: 1 }, { names: ["A", "B", "C", "D", "E", "F", "G", "H"], detective: 1 },
      { names: ["A", "B", "C"], detective: 4 }, { names: ["A", "B", ""], detective: 1 }, { names: ["A", "B", "C"] },
    ]) expect(await events.makeList(d, code, token, bad)).toEqual({ ok: false, error: "bad_request" });
    expect(await events.makeList(d, code, token, { names: ["Ana", "ana", "Jo"], detective: 1 })).toEqual({ ok: false, error: "name_taken" });
    expect(await events.makeList(d, code, token, { names: ["liam", "Ana", "Jo"], detective: 1 })).toEqual({ ok: false, error: "name_taken" });
    expect(await events.makeList(d, code, token, { names: ["Sir", "Ana", "Jo"], detective: 1 })).toEqual({ ok: false, error: "victim_name" });
    expect(must(await events.makeList(d, code, token, { names: ["Ana", "Jo", "Kit"], detective: 0 })).manage!.list[0]!.isDetective).toBe(true);
  });

  it("refuses a list for a custom party, which keeps the open reply form", async () => {
    const { d } = setup();
    const custom = {
      settingId: "manor", victimName: "Vincent", victimTie: "Our host every winter", mood: "dry_serious", roomCount: 4, minutesPerRoom: 10,
    };
    const { code, token } = must(await events.createEvent(d, { ...details, hostName: "Liam", setup: custom }, "ip-1"));
    expect(await events.makeList(d, code, token, { names: ["Ana", "Jo", "Kit"], detective: 1 })).toEqual({ ok: false, error: "bad_request" });
    const pub = must(await events.eventView(d, code, null));
    expect(pub.guestList).toBeNull();
    expect(must(await events.rsvp(d, code, null, { name: "Sam", answer: "going" })).view.you.role).toBe("guest");
  });

  it("gives each guest a card with nothing secret, and the culprit's card has the same shape", async () => {
    const { d } = setup();
    const { code, view } = await party(d);
    const file = storyById("empty-vintage", 6)!;
    const forbidden = [
      ...file.mystery.characters.flatMap(c => [c.secret, c.evening, c.murderer?.whatYouDid, c.murderer?.coverStory]),
      file.mystery.solution.motive, file.mystery.solution.weapon, "murderer", "{{p", "seat", "secret", "kind", "Hash",
    ].filter((s): s is string => !!s);
    const cards = [];
    for (const row of view.manage!.list.filter(r => !r.isHost)) {
      const seen = must(await events.eventView(d, code, row.link));
      expect(seen.you.role).toBe("listed");
      expect(seen.manage).toBeUndefined();
      const json = JSON.stringify(seen);
      for (const s of forbidden) expect(json).not.toContain(s);
      for (const other of view.manage!.list) if (other.link && other.link !== row.link) expect(json).not.toContain(other.link);
      // Only your own character: other characters' names never appear.
      for (const other of view.manage!.list) if (other.id !== row.id && other.character) expect(json).not.toContain(other.character);
      if (seen.you.role === "listed") cards.push(seen.you.card!);
    }
    expect(cards).toHaveLength(5);
    const shape = (c: object) => Object.entries(c).map(([k, v]) => `${k}:${Array.isArray(v) ? `array${v.length}` : typeof v}`).sort();
    for (const card of cards) expect(shape(card)).toEqual(shape(cards[0]!));
    expect(cards.filter(c => c.detective)).toHaveLength(1);
    const ana = cards.find(c => c.name.startsWith("Ana "))!;
    expect(ana.detective).toBe(true);
  });

  it("shows the public only first names and who is in, never characters, cards or links", async () => {
    const { d, store } = setup();
    const { code, token, view } = await party(d);
    must(await events.rsvp(d, code, linkOf(view, "Sam Smith"), { answer: "going" }));
    must(await events.rsvp(d, code, linkOf(view, "Jo"), { answer: "no" }));
    const pub = must(await events.eventView(d, code, null));
    expect(pub.guestList).toEqual([
      { name: "Liam", answer: "going" }, { name: "Sam", answer: "going" }, { name: "Ana", answer: "pending" },
      { name: "Jo", answer: "no" }, { name: "Kit", answer: "pending" }, { name: "Mo", answer: "pending" },
    ]);
    expect(pub.you).toEqual({ role: "visitor" });
    const json = JSON.stringify(pub);
    const file = storyById("empty-vintage", 6)!;
    for (const s of [token, hashToken(token), "Smith", "Houchin", ...view.manage!.list.map(r => r.link ?? "x"),
      ...[...store.listRows.values()].flatMap(r => [r.tokenHash, r.seat, r.id]), ...file.cards.flatMap(c => [c.surname, c.tagline, c.wear]),
      "manage", "detective", "card"]) {
      expect(json).not.toContain(s);
    }
  });

  it("lets listed guests say they're in or out, and nobody else reply", async () => {
    const { d } = setup();
    const { code, token, view } = await party(d);
    const sam = linkOf(view, "Sam Smith");
    expect(must(await events.rsvp(d, code, sam, { answer: "no" })).view.you).toMatchObject({ role: "listed", name: "Sam", answer: "no" });
    expect(await events.rsvp(d, code, sam, { answer: "maybe" })).toEqual({ ok: false, error: "bad_request" });
    expect(await events.rsvp(d, code, null, { name: "Gatecrasher", answer: "going" })).toEqual({ ok: false, error: "invite_only" });
    expect(await events.rsvp(d, code, token, { answer: "going" })).toEqual({ ok: false, error: "not_yours" });
    expect(await events.startEvent(d, code, token, "ip-1")).toEqual({ ok: false, error: "someone_out" });
    must(await events.rsvp(d, code, sam, { answer: "going" }));
    must(await events.startEvent(d, code, token, "ip-1"));
    expect(await events.rsvp(d, code, sam, { answer: "no" })).toEqual({ ok: false, error: "started" });
  });

  it("swaps a name: the card moves to someone new with a new link, and the old link stops working", async () => {
    const { d, store } = setup();
    const { code, token, view } = await party(d);
    const jo = view.manage!.list.find(r => r.name === "Jo")!;
    must(await events.rsvp(d, code, jo.link, { answer: "no" }));
    const swapped = must(await events.swapGuest(d, code, token, { id: jo.id, name: "Bea" }));
    const bea = swapped.manage!.list.find(r => r.id === jo.id)!;
    expect(bea).toMatchObject({ name: "Bea", answer: "pending", character: jo.character });
    expect(bea.link).not.toBe(jo.link);
    expect(must(await events.eventView(d, code, jo.link)).you).toEqual({ role: "visitor" });
    const card = must(await events.eventView(d, code, bea.link)).you;
    expect(card).toMatchObject({ role: "listed", name: "Bea" });
    expect(await events.swapGuest(d, code, token, { id: jo.id, name: "ana" })).toEqual({ ok: false, error: "name_taken" });
    expect(await events.swapGuest(d, code, token, { id: view.manage!.list[0]!.id, name: "Zed" })).toEqual({ ok: false, error: "bad_request" });
    expect(await events.swapGuest(d, code, bea.link, { id: jo.id, name: "Zed" })).toEqual({ ok: false, error: "not_yours" });

    const started = must(await events.startEvent(d, code, token, "ip-1"));
    const names = (await store.guests([...store.games.values()][0]!.id)).map(g => g.name);
    expect(names).toContain("Bea");
    expect(names).not.toContain("Jo");
    expect(must(await game.view(d, started.code, bea.link!))).toMatchObject({ auth: "guest", you: { name: "Bea" } });
    expect(must(await game.view(d, started.code, jo.link!)).auth).toBe("none");
    expect(await events.swapGuest(d, code, token, { id: jo.id, name: "Zed" })).toEqual({ ok: false, error: "started" });
  });

  it("makes each personal link the guest's seat once the game starts", async () => {
    const { d } = setup();
    const { code, token, view } = await party(d);
    expect(must(await events.eventView(d, code, linkOf(view, "Kit"))).game).toBeNull();
    const started = must(await events.startEvent(d, code, token, "ip-1"));
    const after = must(await events.eventView(d, code, linkOf(view, "Kit")));
    expect(after).toMatchObject({ status: "started", game: started.code, you: { role: "listed", name: "Kit" } });
    for (const row of view.manage!.list.filter(r => !r.isHost)) {
      const seat = must(await game.view(d, started.code, row.link));
      expect(seat).toMatchObject({ auth: "guest", stage: "briefs", you: { name: row.name, isHost: false, isDetective: row.isDetective } });
      if (seat.auth === "guest") {
        expect(seat.role.kind).not.toBe("unassigned");
        expect(seat.role.kind === "detective").toBe(row.isDetective);
        if (seat.role.kind === "guest" || seat.role.kind === "murderer") expect(seat.role.surname).toBe(row.character);
      }
    }
    // Nobody can walk in on a game that has a guest list.
    expect(await game.join(d, started.code, "Gatecrasher")).toEqual({ ok: false, error: "started" });
  });

  it("starts once under double taps and two devices, and needs a full list", async () => {
    const { d, store } = setup();
    const { code, token } = must(await events.createEvent(d, { ...details, hostName: "Liam", setup: READY }, "ip-1"));
    expect(await events.startEvent(d, code, token, "ip-1")).toEqual({ ok: false, error: "no_list" });
    must(await events.makeList(d, code, token, { names: ["Ana", "Jo", "Kit"], detective: 3 }));
    const [a, b] = await Promise.all([events.startEvent(d, code, token, "ip-1"), events.startEvent(d, code, token, "ip-1")]);
    const c = must(await events.startEvent(d, code, token, "ip-1"));
    expect(must(a)).toEqual(must(b));
    expect(c).toEqual(must(a));
    expect(store.games.size).toBe(1);
    expect([...store.guestRows.values()]).toHaveLength(4);
    expect(await events.makeList(d, code, token, { names: ["Ana", "Jo", "Kit"], detective: 1 })).toEqual({ ok: false, error: "started" });
  });

  it("remaking the list retires every old link", async () => {
    const { d } = setup();
    const { code, token, view } = await party(d);
    const again = must(await events.makeList(d, code, token, { names: GUESTS, detective: 1 }));
    expect(must(await events.eventView(d, code, linkOf(view, "Ana"))).you).toEqual({ role: "visitor" });
    expect(must(await events.eventView(d, code, linkOf(again, "Ana"))).you.role).toBe("listed");
  });
});

describe("host control that survives a cleared browser", () => {
  it("opens the party from the manage link alone, with every guest link shown again", async () => {
    const { d } = setup();
    const { code, token, view } = await party(d);
    // A fresh browser has nothing but the link.
    const fresh = must(await events.eventView(d, code, token));
    expect(fresh.you).toEqual({ role: "host" });
    expect(fresh.manage!.list).toEqual(view.manage!.list);
    expect(fresh.manage!.card).toMatchObject({ name: expect.stringMatching(/^Liam Houchin /), detective: false });
    expect(fresh.manage!.saved).toBeNull();
    // A guest's link never opens the host's controls.
    expect(must(await events.eventView(d, code, linkOf(view, "Ana"))).manage).toBeUndefined();
  });

  it("lets a signed-in host manage from any device, and only their own parties", async () => {
    const { d } = setup();
    const { code, token } = await party(d, { account: "user-1" });
    const elsewhere = must(await events.eventView(d, code, null, "user-1"));
    expect(elsewhere.you).toEqual({ role: "host" });
    expect(elsewhere.manage!.saved).toBe(true);
    expect(must(await events.eventView(d, code, null, "user-2")).you).toEqual({ role: "visitor" });
    expect(await events.makeList(d, code, null, { names: GUESTS, detective: 1 }, "user-2")).toEqual({ ok: false, error: "not_yours" });
    must(await events.makeList(d, code, null, { names: GUESTS, detective: 1 }, "user-1"));
    // Both devices get the same seat.
    const byAccount = must(await events.startEvent(d, code, null, "ip-2", "user-1"));
    expect(must(await events.startEvent(d, code, token, "ip-1"))).toEqual(byAccount);
  });

  it("saves a party made while signed out to the account later", async () => {
    const { d } = setup();
    const { code, token } = await party(d);
    expect(await events.saveToAccount(d, code, token, null)).toEqual({ ok: false, error: "sign_in" });
    expect(await events.saveToAccount(d, code, null, "user-1")).toEqual({ ok: false, error: "unauthorised" });
    expect(must(await events.saveToAccount(d, code, token, "user-1")).manage!.saved).toBe(true);
    expect(must(await events.eventView(d, code, null, "user-1")).you.role).toBe("host");
    expect(await events.saveToAccount(d, code, token, "user-2")).toEqual({ ok: false, error: "not_yours" });
  });
});
