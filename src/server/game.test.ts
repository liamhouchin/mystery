import { describe, expect, it, vi } from "vitest";
import { PRESETS } from "@/lib/engine/settings";
import { validateMystery } from "@/lib/engine/validate";
import { validMystery } from "@/lib/engine/fixture";
import { zeroUsage, type AttemptResult } from "@/lib/engine/generate";
import type { GenerationInput } from "@/lib/engine/input";
import type { Mystery } from "@/lib/engine/schema";
import * as game from "./game";
import { MemoryStore } from "./memory-store";

import { buildView, tvView, type View } from "./view";

/** The fixture mystery, with every secret and clue made unique so leaks can be spotted. */
function markedMystery(input: GenerationInput): Mystery {
  const m = validMystery(input);
  m.solution.readAloud = "SOLUTION-READ";
  m.solution.motive = "SOLUTION-MOTIVE";
  m.characters.forEach((c) => {
    if (c.secret !== null) c.secret = `SECRET-${c.guest}`;
    c.clues.forEach((x, i) => { x.text = `CLUE-${c.guest}-${i}`; });
    if (c.murderer) {
      c.murderer.whatYouDid = "MURDER-DID";
      c.murderer.coverStory = "MURDER-COVER";
      c.murderer.tips.forEach((t, i) => { t.text = `TIP-${i}`; });
    }
  });
  m.detective.rooms.forEach((r, i) => {
    r.readAloud = `READ-${i}`;
    r.publicEvidence.forEach((p, j) => { p.text = `PUBLIC-${i}-${j}`; });
  });
  return m;
}

const passing = async (input: GenerationInput): Promise<AttemptResult> => ({
  failures: [], usage: zeroUsage(), ms: 1, stopReason: "end_turn", model: "stub",
  mystery: markedMystery(input), next: null,
});
const failing = async (): Promise<AttemptResult> => ({
  failures: ["Laura's clue 1 is wrong"], usage: zeroUsage(), ms: 1, stopReason: "end_turn", model: "stub",
  mystery: null, next: { text: "{}", failures: ["Laura's clue 1 is wrong"] },
});

const NAMES = ["Liam", "Laura", "Tim", "Erin", "Emily", "Mike"];

function setup(opts: { attempt?: typeof passing; murderer?: string } = {}) {
  const store = new MemoryStore();
  let clock = new Date("2026-11-26T20:00:00Z");
  const d: game.Deps = {
    store,
    now: () => clock,
    attempt: opts.attempt ?? passing,
    pickMurderer: () => opts.murderer ?? "Tim",
    limits: { perCreatorPerDay: 5, perDay: 50 },
  };
  return { store, d, tick: (ms: number) => { clock = new Date(clock.getTime() + ms); } };
}

const must = <T>(r: game.Result<T>): T => {
  if (!r.ok) throw new Error(`expected ok, got ${r.error}`);
  return r.value;
};
const guestView = (v: View) => {
  if (v.auth !== "guest") throw new Error(`expected a guest view, got ${v.auth}`);
  return v;
};

/** A lobby with six guests and Erin as detective. Returns each guest's token. */
async function lobby(d: game.Deps, settingId = "manor", roomCount = 4, names = NAMES, difficulty?: string) {
  const created = must(await game.createGame(d, {
    hostName: "Liam", victimName: "Alistair Crane", victimTie: "Our host every winter",
    mood: "dry_serious", roomCount, minutesPerRoom: 10, settingId, difficulty,
  }, "ip-1"));
  const tokens: Record<string, string> = { Liam: created.token };
  for (const n of names.slice(1)) tokens[n] = must(await game.join(d, created.code, n)).token;
  const v = guestView(must(await game.view(d, created.code, tokens.Liam!)));
  const id = (n: string) => v.guests.find((g) => g.name === n)!.id;
  must(await game.setDetective(d, created.code, tokens.Liam!, id("Erin")));
  return { code: created.code, tokens, id };
}

async function started(d: game.Deps) {
  const l = await lobby(d);
  must(await game.generate(d, l.code, l.tokens.Liam!));
  return l;
}

const fromOf = async (d: game.Deps, code: string, token: string) => {
  const v = guestView(must(await game.view(d, code, token)));
  return { stage: v.stage, roomIndex: v.roomIndex };
};

async function revealEarly(d: game.Deps, code: string, token: string) {
  return game.advance(d, code, token, { ...await fromOf(d, code, token), confirmMissing: true });
}
async function advance(d: game.Deps, code: string, token: string) {
  return game.advance(d, code, token, await fromOf(d, code, token));
}

describe("joining", () => {
  it("rejects a taken name, a ninth guest, and joining after the start", async () => {
    const { d } = setup();
    const l = await lobby(d);
    expect(await game.join(d, l.code, "laura")).toEqual({ ok: false, error: "name_taken" });
    must(await game.join(d, l.code, "Priya"));
    must(await game.join(d, l.code, "Sam"));
    expect(await game.join(d, l.code, "Zed")).toEqual({ ok: false, error: "full" });

    const { d: d2 } = setup();
    const l2 = await started(d2);
    expect(await game.join(d2, l2.code, "Zed")).toEqual({ ok: false, error: "started" });
  });

  it("accepts codes typed in lower case", async () => {
    const { d } = setup();
    const l = await lobby(d);
    expect((await game.view(d, l.code.toLowerCase(), null)).ok).toBe(true);
  });

  it("limits games per creator per day", async () => {
    const { d } = setup();
    const body = { hostName: "A", victimName: "V", victimTie: "Our host", mood: "dry_serious", roomCount: 4, minutesPerRoom: 10 };
    for (let i = 0; i < 5; i++) must(await game.createGame(d, body, "ip-9"));
    expect(await game.createGame(d, body, "ip-9")).toEqual({ ok: false, error: "rate_limited" });
    expect((await game.createGame(d, body, "ip-10")).ok).toBe(true);
  });
});

describe("settings", () => {
  const body = { hostName: "Liam", victimName: "V", victimTie: "Our host", mood: "dry_serious", roomCount: 4, minutesPerRoom: 10 };
  it("uses a ready-made setting's rooms", async () => {
    const { d } = setup();
    const c = must(await game.createGame(d, { ...body, settingId: "night-train" }, "ip"));
    const v = guestView(must(await game.view(d, c.code, c.token)));
    expect(v.rooms.map((r) => r.id)).toEqual(["dining-car", "lounge", "sleeper", "compartment"]);
  });
  it("rejects custom creation and still reads legacy settings", async () => {
    const { d, store } = setup();
    Object.assign(d, { rooms: async () => ({ rooms: [] }) });
    expect(await game.createGame(d, { ...body, settingId: "custom", customSetting: "Opera house" }, "ip"))
      .toEqual({ ok: false, error: "bad_request" });
    const c = must(await game.createGame(d, body, "ip"));
    const g = (await store.gameByCode(c.code))!;
    await store.updateGame(g.id, g.version, { config: { ...g.config,
      setting: { id: "custom", name: "Opera", description: "Opera house" } } });
    expect(guestView(must(await game.view(d, c.code, c.token))).rooms).toHaveLength(4);
  });
  it("bounds each creator without counting lobbies as written stories", async () => {
    const { d } = setup();
    d.limits = { perCreatorPerDay: 5, perDay: 7 };
    for (const [ip, expected] of [["one", 5], ["two", 5]] as const) {
      const results = await Promise.all(Array.from({ length: 200 }, () => game.createGame(d, body, ip)));
      expect(results.filter(r => r.ok)).toHaveLength(expected);
    }
  });
  it("returns a lost final attempt to a failed lobby without another call", async () => {
    let calls = 0;
    const { d, store } = setup({ attempt: async input => { calls++; return passing(input); } });
    const l = await lobby(d);
    const g = (await store.gameByCode(l.code))!;
    await store.updateGame(g.id, g.version, {
      stage: "generating", murdererGuestId: l.id("Tim"),
      gen: { ...g.gen, run: 1, attempt: 3, startedAt: "2026-11-26T19:00:00Z" },
    });
    const result = guestView(must(await game.generate(d, l.code, l.tokens.Laura!)));
    expect(calls).toBe(0);
    expect(result.stage).toBe("lobby");
    expect((await store.gameByCode(l.code))!.gen.failed).toBe(true);
  });
  it("refuses an unknown setting or an empty description", async () => {
    const { d } = setup();
    expect(await game.createGame(d, { ...body, settingId: "moon-base" }, "ip")).toEqual({ ok: false, error: "bad_request" });
    expect(await game.createGame(d, { ...body, settingId: "custom", customSetting: " " }, "ip")).toEqual({ ok: false, error: "bad_request" });
  });
});

describe("writing the mystery", () => {
  it("only the host starts it, and only with a detective and 4 to 8 guests", async () => {
    const { d } = setup();
    const created = must(await game.createGame(d, {
      hostName: "Liam", victimName: "V", victimTie: "Our host", mood: "dry_serious", roomCount: 3, minutesPerRoom: 8,
    }, "ip"));
    expect(await game.generate(d, created.code, created.token)).toEqual({ ok: false, error: "not_ready" });

    const { d: d2 } = setup();
    const l = await lobby(d2);
    expect(await game.generate(d2, l.code, l.tokens.Laura!)).toEqual({ ok: false, error: "not_yours" });
    const v = guestView(must(await game.generate(d2, l.code, l.tokens.Liam!)));
    expect(v.stage).toBe("briefs");
  });

  it("keeps trying across requests, then gives up and returns to the lobby", async () => {
    const { d } = setup({ attempt: failing });
    const l = await lobby(d);
    let v = guestView(must(await game.generate(d, l.code, l.tokens.Liam!)));
    expect(v.stage).toBe("generating");
    // Any guest's phone may run the next attempt.
    v = guestView(must(await game.generate(d, l.code, l.tokens.Mike!)));
    expect(v.generation.attempt).toBe(2);
    v = guestView(must(await game.generate(d, l.code, l.tokens.Laura!)));
    expect(v.stage).toBe("lobby");
    expect(v.generation.failed).toBe(true);
    expect(v.generation.canRetry).toBe(true);
    expect(JSON.stringify(v)).not.toContain("Laura's clue"); // failure detail stays on the server
  });

  it("refuses a second attempt while one is running, but takes over a lost one", async () => {
    const { d, store, tick } = setup();
    const l = await lobby(d);
    const g = (await store.gameByCode(l.code))!;
    await store.updateGame(g.id, g.version, {
      stage: "generating", murdererGuestId: l.id("Tim"),
      gen: { ...g.gen, run: 1, attempt: 1, startedAt: new Date("2026-11-26T20:00:00Z").toISOString() },
    });
    expect(await game.generate(d, l.code, l.tokens.Laura!)).toEqual({ ok: false, error: "busy" });
    tick(400_000);
    expect(guestView(must(await game.generate(d, l.code, l.tokens.Laura!))).stage).toBe("briefs");
  });
});

describe("what each phone sees", () => {
  it("gives every phone the same public facts about the victim and the staff, and nothing about the answer", async () => {
    const { d } = setup();
    const l = await started(d);
    const facts = async (name: string) => {
      const v = guestView(must(await game.view(d, l.code, l.tokens[name]!)));
      return { victim: v.victimName, tie: v.victimTie, staff: v.staff };
    };
    const first = await facts("Liam");
    expect(first.victim).toBe("Alistair Crane");
    expect(first.tie).toBe("Our host every winter");
    expect(first.staff.length).toBeGreaterThan(0);
    for (const name of NAMES) expect(await facts(name)).toEqual(first);
  });

  const secretsOf = (m: { guest: string }[]) => m.map((c) => c.guest);

  it("never shows another guest's secret or clues, the culprit, or the solution before the reveal", async () => {
    const { d } = setup();
    const l = await started(d);
    const stages: string[] = [];

    for (let step = 0; step < 6; step++) {
      for (const name of NAMES) {
        const v = guestView(must(await game.view(d, l.code, l.tokens[name]!)));
        stages.push(v.stage);
        const text = JSON.stringify(v);
        for (const other of secretsOf(NAMES.map((guest) => ({ guest })))) {
          if (other === name) continue;
          expect(text).not.toContain(`SECRET-${other}`);
          expect(text).not.toContain(`CLUE-${other}-`);
        }
        if (name !== "Tim") {
          expect(text).not.toContain("MURDER-");
          expect(text).not.toContain("TIP-");
        }
        if (name !== "Erin") {
          expect(text).not.toContain("READ-");
          expect(text).not.toContain("PUBLIC-");
        }
        expect(text).not.toContain("SOLUTION-");
        expect(text).not.toContain("murdererGuestId");
        expect(text).not.toContain("implicatesMurderer");
        // Clues only for rooms reached so far.
        const reached = v.stage === "room" ? v.roomIndex : v.stage === "voting" ? 3 : -1;
        if (name === "Erin") {
          expect(v.role).toMatchObject({ previousExhibits: expect.any(Array) });
          for (let i = reached + 1; i < 4; i++) expect(text).not.toContain(`PUBLIC-${i}-`);
          if (reached > 1) expect(text).toContain("PUBLIC-1-");
        }
        for (let i = reached + 1; i < 4; i++) expect(text).not.toContain(`CLUE-${name}-${i}`);
        if (v.stage === "room") expect(text).toContain(name === "Tim" ? `TIP-${v.roomIndex}` : name === "Erin" ? `READ-${v.roomIndex}` : `CLUE-${name}-${v.roomIndex}`);
      }
      if (step < 5) must(await advance(d, l.code, l.tokens.Erin!)); // stop at voting
    }
    expect(new Set(stages)).toEqual(new Set(["briefs", "room", "voting"]));
  });

  it("keeps the answer on the detective's phone until they show everyone", async () => {
    const { d } = setup();
    const l = await started(d);
    for (let i = 0; i < 5; i++) must(await advance(d, l.code, l.tokens.Erin!));
    must(await game.vote(d, l.code, l.tokens.Erin!, l.id("Tim")));
    const reading = guestView(must(await revealEarly(d, l.code, l.tokens.Erin!)));
    expect(reading.stage).toBe("reveal");
    expect(reading.reveal).toMatchObject({ shown: false, readAloud: "SOLUTION-READ" });
    for (const name of NAMES.filter(n => n !== "Erin")) {
      const v = guestView(must(await game.view(d, l.code, l.tokens[name]!)));
      expect(v).toMatchObject({ stage: "reveal", reveal: null });
      expect(JSON.stringify(v)).not.toContain("SOLUTION-");
      if (name !== "Tim") expect(JSON.stringify(v)).not.toContain("MURDER-");
    }
    expect(await advance(d, l.code, l.tokens.Laura!)).toEqual({ ok: false, error: "not_yours" });

    const from = await fromOf(d, l.code, l.tokens.Erin!);
    must(await game.advance(d, l.code, l.tokens.Erin!, from));
    must(await game.advance(d, l.code, l.tokens.Erin!, from)); // a double tap changes nothing
    for (const name of NAMES) {
      const { reveal } = guestView(must(await game.view(d, l.code, l.tokens[name]!)));
      expect(reveal).toMatchObject({ shown: true, murderer: { name: "Tim" } });
      expect(reveal!.secrets.map(x => x.text)).toEqual(NAMES.filter(n => n !== "Erin").map(n => expect.stringContaining(`SECRET-${n}`)));
    }
    expect(await advance(d, l.code, l.tokens.Erin!)).toEqual({ ok: false, error: "not_ready" });
  });

  it("lets the host show everyone if the detective's phone dies", async () => {
    const { d } = setup();
    const l = await started(d);
    for (let i = 0; i < 5; i++) must(await advance(d, l.code, l.tokens.Erin!));
    expect(guestView(must(await revealEarly(d, l.code, l.tokens.Liam!))).reveal).toBeNull();
    expect(guestView(must(await advance(d, l.code, l.tokens.Liam!))).reveal?.shown).toBe(true);
  });

  it("gives awards from the votes", async () => {
    const finish = async (ballots: [string, string][]) => {
      const { d } = setup();
      const l = await started(d);
      for (let i = 0; i < 5; i++) must(await advance(d, l.code, l.tokens.Erin!));
      for (const [who, suspect] of ballots) must(await game.vote(d, l.code, l.tokens[who]!, l.id(suspect)));
      must(await revealEarly(d, l.code, l.tokens.Liam!));
      const { reveal } = guestView(must(await advance(d, l.code, l.tokens.Liam!)));
      return reveal!.awards.map(a => [a.kind, a.guestIds.map(id => NAMES.find(n => l.id(n) === id))]);
    };
    expect(await finish([["Laura", "Mike"], ["Mike", "Tim"], ["Erin", "Mike"], ["Liam", "Tim"]]))
      .toEqual([["first_right", ["Mike"]], ["wrongly_accused", ["Mike"]]]);
    expect(await finish([["Laura", "Mike"], ["Mike", "Laura"]]))
      .toEqual([["fooled_everyone", ["Tim"]], ["wrongly_accused", ["Laura", "Mike"]]]);
    // Nobody voted, so nobody was fooled.
    expect(await finish([])).toEqual([]);
  });

  it("gives the same view after a reload", async () => {
    const { d } = setup();
    const l = await started(d);
    must(await advance(d, l.code, l.tokens.Erin!));
    const a = must(await game.view(d, l.code, l.tokens.Laura!));
    const b = must(await game.view(d, l.code, l.tokens.Laura!));
    expect(b).toEqual(a);
  });

  it("shows only the roster to a phone without a token", async () => {
    const { d } = setup();
    const l = await started(d);
    const v = must(await game.view(d, l.code, null));
    expect(v.auth).toBe("none");
    expect(JSON.stringify(v)).not.toMatch(/SECRET-|CLUE-|MURDER-|TIP-|READ-|SOLUTION-/);
  });
});

describe("moving the evening on", () => {
  it("only the host and detective can advance", async () => {
    const { d } = setup();
    const l = await started(d);
    expect(await advance(d, l.code, l.tokens.Laura!)).toEqual({ ok: false, error: "not_yours" });
    expect(guestView(must(await advance(d, l.code, l.tokens.Liam!))).stage).toBe("room");
    expect(guestView(must(await advance(d, l.code, l.tokens.Erin!))).roomIndex).toBe(1);
  });

  it("ignores a double tap, so no room is skipped", async () => {
    const { d } = setup();
    const l = await started(d);
    must(await advance(d, l.code, l.tokens.Erin!));
    const from = await fromOf(d, l.code, l.tokens.Erin!); // room 0
    must(await game.advance(d, l.code, l.tokens.Erin!, from));
    const v = guestView(must(await game.advance(d, l.code, l.tokens.Erin!, from)));
    expect(v.stage).toBe("room");
    expect(v.roomIndex).toBe(1);
  });

  it("is not blocked by votes landing just before the tap", async () => {
    const { d } = setup();
    const l = await started(d);
    for (let i = 0; i < 5; i++) must(await advance(d, l.code, l.tokens.Erin!));
    must(await game.vote(d, l.code, l.tokens.Erin!, l.id("Tim")));
    const from = await fromOf(d, l.code, l.tokens.Erin!);
    // Other guests vote after the detective's phone last looked.
    must(await game.vote(d, l.code, l.tokens.Laura!, l.id("Tim")));
    must(await game.vote(d, l.code, l.tokens.Mike!, l.id("Tim")));
    expect(guestView(must(await game.advance(d, l.code, l.tokens.Erin!, { ...from, confirmMissing: true }))).stage).toBe("reveal");
  });

  it("the detective reveals only after sealing their own answer; the host can confirm a skip", async () => {
    const { d } = setup();
    const l = await started(d);
    for (let i = 0; i < 5; i++) must(await advance(d, l.code, l.tokens.Erin!));
    expect(await advance(d, l.code, l.tokens.Erin!)).toEqual({ ok: false, error: "not_ready" });
    expect(guestView(must(await revealEarly(d, l.code, l.tokens.Liam!))).stage).toBe("reveal");
  });
});

describe("accusations", () => {
  it("seals one answer per guest and refuses the detective or yourself as suspect", async () => {
    const { d } = setup();
    const l = await started(d);
    for (let i = 0; i < 5; i++) must(await advance(d, l.code, l.tokens.Erin!));
    expect(await game.vote(d, l.code, l.tokens.Laura!, l.id("Laura"))).toEqual({ ok: false, error: "bad_request" });
    expect(await game.vote(d, l.code, l.tokens.Laura!, l.id("Erin"))).toEqual({ ok: false, error: "bad_request" });
    must(await game.vote(d, l.code, l.tokens.Laura!, l.id("Tim")));
    expect(await game.vote(d, l.code, l.tokens.Laura!, l.id("Mike"))).toEqual({ ok: false, error: "sealed" });
  });

  it("catches the culprit only when more than half of the others name them", async () => {
    const run = async (rightVoters: string[]) => {
      const { d } = setup();
      const l = await started(d);
      for (let i = 0; i < 5; i++) must(await advance(d, l.code, l.tokens.Erin!));
      for (const n of rightVoters) must(await game.vote(d, l.code, l.tokens[n]!, l.id("Tim")));
      must(await revealEarly(d, l.code, l.tokens.Liam!));
      return guestView(must(await advance(d, l.code, l.tokens.Liam!))).reveal!;
    };
    // Jury is everyone but Tim: 5 guests. Three is more than half; missing answers count as wrong.
    expect((await run(["Laura", "Erin", "Mike"])).caught).toBe(true);
    const r = await run(["Laura", "Erin"]);
    expect(r.caught).toBe(false);
    expect(r.rightCount).toBe(2);
    expect(r.juryCount).toBe(5);
  });
});

describe("coming back in", () => {
  it("lets a guest back in only once the host or detective approves, and retires the old token", async () => {
    const { d } = setup();
    const l = await started(d);
    must(await advance(d, l.code, l.tokens.Erin!));

    const pending = must(await game.requestRejoin(d, l.code, l.id("Laura"))).token;
    const waiting = must(await game.view(d, l.code, pending));
    expect(waiting.auth).toBe("pending");
    expect(JSON.stringify(waiting)).not.toContain("SECRET-Laura");

    const erin = guestView(must(await game.view(d, l.code, l.tokens.Erin!)));
    expect(erin.rejoinRequests.map((g) => g.name)).toEqual(["Laura"]);
    const requestId = erin.rejoinRequests[0]!.requestId;
    expect(await game.answerRejoin(d, l.code, l.tokens.Mike!, requestId, true)).toEqual({ ok: false, error: "not_yours" });
    must(await game.answerRejoin(d, l.code, l.tokens.Laura!, requestId, true));
    must(await game.answerRejoin(d, l.code, l.tokens.Erin!, requestId, true));

    const back = guestView(must(await game.view(d, l.code, pending)));
    expect(back.you.name).toBe("Laura");
    expect(back.stage).toBe("room");
    expect(JSON.stringify(back)).toContain("CLUE-Laura-0");
    expect(must(await game.view(d, l.code, l.tokens.Laura!)).auth).toBe("none");
  });

  it("a refused request leaves the guest's old token working", async () => {
    const { d } = setup();
    const l = await started(d);
    const { token: pending, requestId } = must(await game.requestRejoin(d, l.code, l.id("Laura")));
    must(await game.answerRejoin(d, l.code, l.tokens.Liam!, requestId, false));
    expect(must(await game.view(d, l.code, pending)).auth).toBe("none");
    expect(must(await game.view(d, l.code, l.tokens.Laura!)).auth).toBe("guest");
  });
});

describe("lobby portraits", () => {
  it("keeps concurrent choices, rejects impersonation and locks on start", async () => {
    const { d } = setup();
    const { tokens, code, id } = await lobby(d);
    const look = { portrait: 7, accessory: 4 };
    const save = (token: string | null, body: unknown) => game.setAppearance(d, code, token, body);
    expect(await save(null, look)).toMatchObject({ error: "unauthorised" });
    for (const bad of [{ guestId: id("Tim") }, { portrait: 8 }, { accessory: -1 }, { portrait: 0.5 }]) {
      expect(await save(tokens.Liam!, { ...look, ...bad })).toMatchObject({ error: "bad_request" });
    }
    const other = { portrait: 1, accessory: 0 };
    const results = await Promise.all([save(tokens.Liam!, look), save(tokens.Tim!, other)]);
    results.forEach(must);
    const check = async () => {
      const v = must(await game.view(d, code, tokens.Laura!));
      expect(v.guests.find(g => g.name === "Liam")?.appearance).toEqual(look);
      expect(v.guests.find(g => g.name === "Tim")?.appearance).toEqual(other);
    };
    await check();
    must(await game.generate(d, code, tokens.Liam!));
    expect(await save(tokens.Tim!, look)).toMatchObject({ error: "started" });
    await check();
  });
});

describe("seat recovery", () => {
  async function recovery(target = "Laura", combined = false) {
    const ctx = setup();
    const { d, tick } = ctx;
    const l = await lobby(d);
    const { code, tokens, id } = l;
    if (combined) must(await game.setDetective(d, code, tokens.Liam!, id("Liam")));
    must(await game.generate(d, code, tokens.Liam!));
    tick(31_000);
    const see = async (token: string) => must(await game.view(d, code, token));
    const ask = async () => must(await game.requestRejoin(d, code, id(target)));
    const answer = (name: string, requestId: string, yes = true) =>
      game.answerRejoin(d, code, tokens[name]!, requestId, yes);
    return { ...ctx, ...l, see, ask, answer };
  }

  it("matches codes, closes competing requests and never shows a stranger a role", async () => {
    const { ask, answer, see, tokens } = await recovery();
    const real = await ask(), other = await ask();
    const banners = guestView(await see(tokens.Liam!)).rejoinRequests;
    expect(banners).toHaveLength(2);
    expect(new Set(banners.map(b => b.shortCode)).size).toBe(2);
    expect(await see(real.token)).toMatchObject({ auth: "pending", shortCode: banners.find(b => b.requestId === real.requestId)!.shortCode });
    must(await answer("Liam", real.requestId));
    expect(guestView(await see(real.token)).you.name).toBe("Laura");
    expect(await see(other.token)).not.toHaveProperty("role");
    expect(await see(tokens.Laura!)).toMatchObject({ auth: "none", reason: "replaced" });
  });

  it("resolves simultaneous answers once", async () => {
    const { ask, answer } = await recovery();
    const r = await ask();
    const results = await Promise.all([answer("Liam", r.requestId), answer("Erin", r.requestId, false)]);
    expect(results.filter(r => r.ok)).toHaveLength(1);
    expect(results).toContainEqual({ ok: false, error: "answered" });
  });

  it("caps simultaneous requests and releases a cancelled slot", async () => {
    const { d, code, id, ask } = await recovery();
    const r = await ask();
    const results = await Promise.all(Array.from({ length: 5 }, () => game.requestRejoin(d, code, id("Laura"))));
    expect(results.filter(r => r.ok)).toHaveLength(2);
    must(await game.cancelRejoin(d, code, r.token));
    await ask();
  });

  it("requires the active phone's consent and lets it refuse", async () => {
    const { ask, answer, see, tokens } = await recovery();
    await see(tokens.Laura!);
    for (const agree of [false, true]) {
      const r = await ask();
      must(await answer("Liam", r.requestId));
      expect((await see(r.token)).auth).toBe("pending");
      expect(guestView(await see(tokens.Laura!)).rejoinRequests[0]?.requestId).toBe(r.requestId);
      must(await answer("Laura", r.requestId, agree));
      expect((await see(r.token)).auth).toBe(agree ? "guest" : "none");
    }
  });

  it("throttles presence without changing the game version", async () => {
    const { store, tick, see, tokens, id } = await recovery();
    const last = () => store.guestRows.get(id("Mike"))!.lastSeenAt;
    const before = last();
    const v = await see(tokens.Mike!);
    expect(last()).not.toBe(before);
    const first = last();
    tick(14_999);
    await see(tokens.Mike!);
    expect(last()).toBe(first);
    tick(1);
    expect((await see(tokens.Mike!)).version).toBe(v.version);
    expect(last()).not.toBe(first);
  });

  it.each([true, false])("needs two distinct peers when leadership is lost (combined %s)", async combined => {
    const { ask, answer, see } = await recovery("Liam", combined);
    const r = await ask();
    must(await answer("Mike", r.requestId));
    await answer("Mike", r.requestId);
    expect((await see(r.token)).auth).toBe("pending");
    must(await answer("Emily", r.requestId));
    expect((await see(r.token)).auth).toBe("guest");
  });
});

const small = { hostName: "Lee", victimName: "Pat Smith", victimTie: "Our friend",
  mood: "dry_serious", roomCount: 3, minutesPerRoom: 10 };

it("recovers a two-person lobby with one approval", async () => {
  const { d, tick } = setup();
  const { code, token } = must(await game.createGame(d, small, "one"));
  const peer = must(await game.join(d, code, "Joe"));
  const host = guestView(must(await game.view(d, code, token))).you.id;
  tick(31_000);
  const r = must(await game.requestRejoin(d, code, host));
  must(await game.answerRejoin(d, code, peer.token, r.requestId, true));
  expect(guestView(must(await game.view(d, code, r.token))).you.isHost).toBe(true);
});

it("lets only the host remove another lobby seat, clearing its look and detective", async () => {
  const { d, store } = setup();
  const { code, tokens, id } = await lobby(d);
  const remove = (who: string, target: string) => game.removeGuest(d, code, tokens[who]!, id(target));
  must(await game.setAppearance(d, code, tokens.Erin!, { portrait: 1, accessory: 1 }));
  expect((await remove("Mike", "Erin")).ok).toBe(false);
  expect((await remove("Liam", "Liam")).ok).toBe(false);
  expect(must(await remove("Liam", "Erin")).detectiveId).toBeNull();
  expect((await store.gameByCode(code))!.config.appearances?.[id("Erin")]).toBeUndefined();
  expect(must(await game.view(d, code, tokens.Erin!))).toMatchObject({ auth: "none", reason: "removed" });
  must(await game.setDetective(d, code, tokens.Liam!, id("Mike")));
  must(await game.generate(d, code, tokens.Liam!));
  expect((await remove("Liam", "Mike")).ok).toBe(false);
});

it("returns the existing seat on join", async () => {
  const { d } = setup();
  const { code, tokens } = await lobby(d);
  expect(must(await game.join(d, code, "Other", tokens.Mike)).token).toBe(tokens.Mike);
});
it("rejects a victim name collision at creation and join", async () => {
  const { d } = setup();
  expect((await game.createGame(d, { ...small, hostName: " PAT " }, "one")).ok).toBe(false);
  const { code } = must(await game.createGame(d, small, "one"));
  expect((await game.join(d, code, "pat")).ok).toBe(false);
});
it("rejects an insert delayed until after Start", async () => {
  const { d, store } = setup();
  const { code, tokens } = await lobby(d);
  const insert = store.insertGuest.bind(store);
  store.insertGuest = async guest => {
    must(await game.generate(d, code, tokens.Liam!));
    return insert(guest);
  };
  expect(await game.join(d, code, "Late")).toEqual({ ok: false, error: "started" });
});
it("retries detective conflicts and reports busy if none save", async () => {
  const { d, store } = setup();
  const { code, tokens, id } = await lobby(d);
  const update = store.updateGame.bind(store);
  let skip = 1;
  store.updateGame = async (...args) => skip-- > 0 ? null : update(...args);
  const choose = () => game.setDetective(d, code, tokens.Liam!, id("Mike"));
  expect(must(await choose()).detectiveId).toBe(id("Mike"));
  skip = 10;
  expect(await choose()).toEqual({ ok: false, error: "busy" });
});

it("offers recovery in a full lobby and shows the request code and Cancel", async () => {
  const { createElement } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { JoinScreen, PendingScreen } = await import("@/client/screens/entry");
  const { d } = setup();
  const { code, id } = await lobby(d);
  must(await game.join(d, code, "Sam"));
  must(await game.join(d, code, "Al"));
  const v = must(await game.view(d, code, null));
  if (v.auth !== "none") throw new Error("unexpected seat");
  expect(renderToStaticMarkup(createElement(JoinScreen, { v, onDone() {} }))).toContain("Already joined?");
  const r = must(await game.requestRejoin(d, code, id("Laura")));
  const waiting = must(await game.view(d, code, r.token));
  if (waiting.auth !== "pending") throw new Error("expected pending request");
  const html = renderToStaticMarkup(createElement(PendingScreen, { v: waiting, cancel() {}, error: null }));
  expect(html).toContain(waiting.shortCode);
  expect(html).toContain("Cancel");
});

it("rechecks consent if the old phone wakes during approval", async () => {
  const { d, store, tick } = setup();
  const { code, tokens, id } = await started(d);
  tick(31_000);
  must(await game.view(d, code, tokens.Liam!));
  const r = must(await game.requestRejoin(d, code, id("Laura")));
  const save = store.changeSeat.bind(store);
  store.changeSeat = async (...args) => {
    store.changeSeat = save;
    must(await game.view(d, code, tokens.Laura!));
    return save(...args);
  };
  must(await game.answerRejoin(d, code, tokens.Liam!, r.requestId, true));
  expect(must(await game.view(d, code, r.token)).auth).toBe("pending");
  tick(300_000);
  expect(must(await game.view(d, code, r.token)).auth).toBe("none");
  expect(await game.answerRejoin(d, code, tokens.Liam!, r.requestId, true)).toMatchObject({ error: "answered" });
});

it("keeps a generation result when a phone asks to rejoin during writing", async () => {
  const { d } = setup();
  const { code, tokens, id } = await lobby(d);
  d.attempt = async input => {
    must(await game.requestRejoin(d, code, id("Laura")));
    return passing(input);
  };
  expect(must(await game.generate(d, code, tokens.Liam!)).stage).toBe("briefs");
});

describe("party voting", () => {
  it("requires confirmation to skip votes and closes the ballot even for a racing submit", async () => {
    const { d, store } = setup();
    const l = await started(d);
    const host = l.tokens.Liam!;
    const submit = () => game.vote(d, l.code, l.tokens.Laura!, l.id("Tim"));
    expect(await submit()).toMatchObject({ error: "voting_closed" });
    for (let i = 0; i < 5; i++) must(await advance(d, l.code, host));
    expect(await advance(d, l.code, host)).toMatchObject({ error: "votes_missing" });
    const from = { ...await fromOf(d, l.code, host), confirmMissing: true };
    expect(await game.advance(d, l.code, l.tokens.Erin!, from)).toMatchObject({ error: "not_ready" });
    const insert = store.insertVote.bind(store);
    store.insertVote = async vote => {
      must(await game.advance(d, l.code, host, from));
      return insert(vote);
    };
    expect(await submit()).toMatchObject({ error: "voting_closed" });
    expect(store.voteRows).toHaveLength(0);
  });

  it("accepts a retry only for the original suspect and reveals normally with every vote", async () => {
    const { d } = setup();
    const l = await started(d);
    for (let i = 0; i < 5; i++) must(await advance(d, l.code, l.tokens.Erin!));
    for (const name of [...NAMES, "Laura"]) {
      must(await game.vote(d, l.code, l.tokens[name]!, l.id(name === "Tim" ? "Laura" : "Tim")));
    }
    expect(guestView(must(await advance(d, l.code, l.tokens.Erin!))).stage).toBe("reveal");
  });
});

describe("no-notebook party flow", () => {
  it.each(PRESETS)("finishes $name at every party size and room count", async ({ id }) => {
    for (const count of [4, 5, 6, 7, 8]) {
      for (const rounds of [3, 4, 5]) {
        const names = [...NAMES, "Sam", "Priya"].slice(0, count);
        const { d } = setup({ attempt: async input => {
          const mystery = validMystery(input);
          expect(validateMystery(mystery, input)).toEqual([]);
          return { ...await passing(input), mystery };
        } });
        const l = await lobby(d, id, rounds, names);
        const host = l.tokens.Liam!;
        const detective = l.tokens.Erin!;
        expect(guestView(must(await game.generate(d, l.code, host))).stage).toBe("briefs");
        for (let i = 0; i < rounds; i++) {
          expect(guestView(must(await advance(d, l.code, detective)))).toMatchObject({ stage: "room", roomIndex: i });
        }
        expect(guestView(must(await advance(d, l.code, detective))).stage).toBe("voting");
        for (const name of names) must(await game.vote(d, l.code, l.tokens[name]!, l.id(name === "Tim" ? "Laura" : "Tim")));
        const result = guestView(must(await advance(d, l.code, detective)));
        expect(result.reveal?.rightCount).toBe(count - 1);
        expect(result.reveal?.howItFits[0]).toContain(result.rooms[0]!.name);
      }
    }
  });
});

describe("party preferences", () => {
  it("matches surname case in both private and public views without changing lobby names", async () => {
    const { d } = setup();
    const l = await lobby(d, "manor", 3, ["Liam", "Tim", "Erin", "josé B", "JoAnn"]);
    must(await game.generate(d, l.code, l.tokens.Liam!));
    const seat = guestView(must(await game.view(d, l.code, l.tokens["josé B"]!)));
    expect(seat.role).toMatchObject({ surname: "thorne" });
    expect(seat.guests[3]).toMatchObject({ name: "josé B", surname: "thorne" });
    expect(seat.guests[4]).toMatchObject({ name: "JoAnn", surname: "Marsh" });
  });

  it.each(["rookie", "classic", "expert", undefined])("sends %s difficulty to the writer", async difficulty => {
    let received;
    const { d } = setup({ attempt: async input => { received = input.difficulty; return passing(input); } });
    const l = await lobby(d, "manor", 3, NAMES, difficulty);
    must(await game.generate(d, l.code, l.tokens.Liam!));
    expect(received).toBe(difficulty ?? "classic");
  });
});

describe("selfies", () => {
  const look = { portrait: 2, accessory: 1 };
  it("keeps a cropped selfie out of public views, polls and story generation", async () => {
    const { default: sharp } = await import("sharp");
    const jpeg = await sharp({ create: { width: 320, height: 320, channels: 3, background: "tan" } })
      .withMetadata().jpeg().toBuffer();
    const selfie = jpeg.toString("base64");
    let writing = "";
    const { d } = setup({ attempt: input => { writing = JSON.stringify(input); return passing(input); } });
    const { tokens, code, id } = await lobby(d);
    const save = () => game.setAppearance(d, code, tokens.Tim!, { ...look, selfie });
    const saved = guestView(must(await save()));
    const portrait = saved.guests.find(g => g.name === "Tim")!.appearance!;
    const photo = portrait.selfieId!;
    expect(photo).toBeTruthy();
    expect(JSON.stringify(saved)).not.toContain("/9j/");
    const pending = must(await game.requestRejoin(d, code, id("Tim")));
    for (const token of [null, pending.token]) {
      expect(JSON.stringify(must(await game.view(d, code, token)))).not.toContain(photo);
      expect(await game.getSelfie(d, code, token, photo)).toMatchObject({ error: "unauthorised" });
    }
    const read = () => game.getSelfie(d, code, tokens.Laura!, photo);
    const image = must(await read());
    const meta = await sharp(Buffer.from(image, "base64")).metadata();
    expect(meta.width).toBe(320);
    expect(meta.exif).toBeUndefined();
    must(await game.setAppearance(d, code, tokens.Tim!, { ...portrait, accessory: 3 }));
    expect(must(await read())).toEqual(image);
    expect(await game.setAppearance(d, code, tokens.Laura!, portrait)).toMatchObject({ error: "bad_request" });
    must(await game.setAppearance(d, code, tokens.Tim!, look));
    expect(await read()).toMatchObject({ error: "not_found" });
    must(await save());
    must(await game.generate(d, code, tokens.Liam!));
    expect(writing).not.toMatch(/selfie|\/9j\//);
    expect(await save()).toMatchObject({ error: "started" });
  });

  it("rejects invalid, excessive, and unsigned uploads", async () => {
    const { d } = setup();
    const { code, tokens } = await lobby(d);
    for (const selfie of ["data:image/svg+xml,hi", "/9j/AAAA", "a".repeat(150000)]) {
      expect(await game.setAppearance(d, code, tokens.Tim!, { ...look, selfie })).toMatchObject({ error: "bad_request" });
    }
    expect(await game.setAppearance(d, code, null, { ...look, selfie: "/9j/AAAA" })).toMatchObject({ error: "unauthorised" });
  });
});

it("keeps player text out of validation and provider logs", async () => {
  for (const attempt of [failing, async () => { throw new Error("Laura"); }]) {
    const { d } = setup({ attempt });
    const logs: string[] = [];
    d.log = msg => logs.push(msg);
    const l = await lobby(d);
    must(await game.generate(d, l.code, l.tokens.Liam!));
    expect(logs.join("")).toMatch(/attempt/);
    expect(logs.join("")).not.toContain("Laura");
  }
});

describe("ready-made cases", () => {
  it.each([4, 5, 6, 7, 8])("casts %i seats without a model call or a generating stage", async size => {
    let calls = 0;
    const { d, store } = setup({ attempt: async input => { calls++; return passing(input); } });
    const names = ["Ana Lee", "J.J.", "émile", "$&", "jo", "Álex", "Al", "O’Neil"].slice(0, size);
    const host = must(await game.createGame(d, {
      storyId: "empty-vintage", hostName: names[0], settingId: "manor", minutesPerRoom: 8,
    }, "ip"));
    for (const name of names.slice(1)) must(await game.join(d, host.code, name));
    const guests = (await store.guests((await store.gameByCode(host.code))!.id));
    must(await game.setDetective(d, host.code, host.token, guests[1]!.id));
    const before = (await store.gameByCode(host.code))!;
    const v = guestView(must(await game.generate(d, host.code, host.token)));
    const after = (await store.gameByCode(host.code))!;
    expect(v.stage).toBe("briefs");
    expect(after.version).toBe(before.version + 1);
    expect(calls).toBe(0);
    expect(after.mystery!.characters.find(c => c.kind === "detective")!.guest).toBe(guests[1]!.name);
    expect(after.mystery!.solution.murderer).toBe(guests.find(g => g.id === after.murdererGuestId)!.name);
    expect(JSON.stringify(after.mystery)).not.toContain("{{p");
    expect(JSON.stringify(v)).not.toContain("solution");
  });
});

describe("character handbook in the view", () => {
  async function party() {
    const { d, store } = setup();
    const names = ["Ana", "Ben", "Cy", "Dee", "Eli"];
    const host = must(await game.createGame(d, { storyId: "will-at-midnight", hostName: names[0], settingId: "castle", minutesPerRoom: 8 }, "ip"));
    const tokens: Record<string, string> = { [names[0]!]: host.token };
    for (const n of names.slice(1)) tokens[n] = must(await game.join(d, host.code, n)).token;
    const guests = await store.guests((await store.gameByCode(host.code))!.id);
    must(await game.setDetective(d, host.code, host.token, guests[1]!.id));
    must(await game.generate(d, host.code, host.token));
    const g = (await store.gameByCode(host.code))!;
    return { d, code: host.code, tokens, murderer: guests.find(x => x.id === g.murdererGuestId)!.name, names };
  }

  it("gives every phone the same shape, only its own answers, and names filled in", async () => {
    const { d, code, tokens, murderer, names } = await party();
    const views = await Promise.all(names.map(async n => ({ n, v: guestView(must(await game.view(d, code, tokens[n]!))) })));
    const shape = (f: { character: { q: string }[]; rules: { q: string }[] }) =>
      JSON.stringify([f.character.map(i => i.q), f.rules.map(i => i.q)]);
    for (const { v } of views) {
      expect(v.faq.character).toHaveLength(4);
      expect(v.faq.rules).toHaveLength(3);
      expect(shape(v.faq)).toBe(shape(views[0]!.v.faq));
      expect(JSON.stringify(v.faq)).not.toMatch(/\{\{p\d\}\}/);
    }
    // Nobody else's answers travel to a phone: an innocent's view never carries the culprit's cover story.
    const cover = views.find(x => x.n === murderer)!.v.faq.character[1]!.a;
    for (const { n, v } of views) if (n !== murderer) expect(JSON.stringify(v.faq)).not.toContain(cover);
    expect(JSON.stringify(views.find(x => x.n === murderer)!.v.faq)).toContain(cover);
  });

  it("is empty for a written story and follows the stage", async () => {
    const written = setup();
    const l = await started(written.d);
    expect(guestView(must(await game.view(written.d, l.code, l.tokens.Liam!))).faq).toEqual({ character: [], rules: [] });

    const { d, code, tokens } = await party();
    const stageOf = async () => guestView(must(await game.view(d, code, tokens.Cy!))).faq;
    expect((await stageOf()).character).toHaveLength(4);
    must(await game.advance(d, code, tokens.Ben!, await fromOf(d, code, tokens.Ben!)));
    expect((await stageOf()).character).toHaveLength(5);
  });
});

it("reserves global written capacity at start and refuses excess calls", async () => {
  let calls = 0;
  const { d } = setup({ attempt: async input => { calls++; return passing(input); } });
  d.limits = { perCreatorPerDay: 5, perDay: 1 };
  const rooms = await Promise.all([lobby(d), lobby(d)]);
  const results = await Promise.allSettled(rooms.map(l => game.generate(d, l.code, l.tokens.Liam!)));
  expect(calls).toBe(1);
  expect(results.filter(r => r.status === "fulfilled")).toHaveLength(1);
  expect(results.find(r => r.status === "rejected")).toMatchObject({ reason: { reason: "rate_limited" } });
});

describe("shared TV", () => {
  it("returns the same uncached board with no token or a murderer token", async () => {
    const { d } = setup();
    const { code, tokens } = await started(d);
    const http = await import("./http");
    const { GET } = await import("@/app/api/games/[code]/tv/route");
    const mock = vi.spyOn(http, "deps").mockReturnValue(d);
    try {
      const read = async (headers: HeadersInit) => {
        const request = new Request(`http://localhost/api/games/${code}/tv`, { headers });
        const response = await GET(request, { params: Promise.resolve({ code }) });
        expect(response.status).toBe(200);
        expect(response.headers.get("cache-control")).toBe("no-store");
        return response.json();
      };
      const board = await read({});
      expect(board).toMatchObject({ stage: "briefs", reveal: null });
      expect(await read({ [http.TOKEN_HEADER]: tokens.Tim! })).toEqual(board);
    } finally {
      mock.mockRestore();
    }
  });

  it("exposes only the public board, even while the detective has the answer", async () => {
    const { d, store } = setup();
    const { code, id } = await started(d);
    const g = (await store.gameByCode(code))!;
    const guests = await store.guests(g.id);
    const rooms = g.config.rooms;
    const now = d.now!();
    g.config.appearances = { [id("Tim")]: { portrait: 7, accessory: 2, selfieId: "private-photo" } };
    const votes = ["Erin", "Liam", "Emily"].map(name => ({
      gameId: g.id, guestId: id(name), suspectGuestId: id("Tim"), createdAt: now.toISOString(),
    }));
    const stages = [
      ["lobby", 0, 0], ["generating", 0, 0], ["briefs", 0, 0],
      ...rooms.map((_, i) => ["room", i, i + 1] as const),
      ["voting", 3, 4], ["reveal", 3, 4], ["reveal", 4, 4],
    ] as const;
    for (const [stage, roomIndex, reached] of stages) {
      const state = { ...g, stage, roomIndex, guests, votes, roomStartedAt: now.toISOString() };
      const board = tvView(state, now);
      const shown = stage === "reveal" && roomIndex === 4;
      expect(board).toStrictEqual({
        title: g.mystery!.title, settingName: g.config.setting.name, stage,
        serverNow: now.toISOString(), minutesPerRoom: 10,
        roomStartedAt: stage === "room" ? now.toISOString() : null,
        roomIndex: stage === "room" ? roomIndex : null,
        rooms: rooms.map((r, i) => ({ name: r.name, readAloud: i < reached ? `READ-${i}` : null })),
        guests: guests.map(({ name }, i) => ({ name, portrait: name === "Tim" ? 7 : i })),
        reveal: shown ? { culprit: "Tim", caught: true } : null,
      });
      for (const name of ["Erin", "Tim", "Laura"]) {
        const phone = guestView(buildView(state, guests, votes, guests.find(p => p.name === name)!,
          undefined, now, [], null));
        expect(board).not.toHaveProperty("role");
        const privateText = JSON.stringify(phone.role).match(/(?:SECRET|TIP|PUBLIC|CLUE|MURDER)-[\w-]+/g) ?? [];
        for (const value of privateText) expect(JSON.stringify(board)).not.toContain(value);
        if (stage === "reveal" && name === "Erin") expect(phone.reveal).toBeTruthy();
      }
    }
  });
});
