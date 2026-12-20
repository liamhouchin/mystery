import { describe, expect, it } from "vitest";
import { validMystery } from "@/lib/engine/fixture";
import { zeroUsage, type AttemptResult } from "@/lib/engine/generate";
import type { GenerationInput } from "@/lib/engine/input";
import type { Mystery } from "@/lib/engine/schema";
import * as game from "./game";
import { MemoryStore } from "./memory-store";
import { fallbackRooms } from "@/lib/engine/rooms";
import { MAX_ATTEMPTS_PER_RUN as MAX_ATTEMPTS, type View } from "./view";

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
async function lobby(d: game.Deps) {
  const created = must(await game.createGame(d, {
    hostName: "Liam", victimName: "Alistair Crane", victimTie: "Our host every winter",
    mood: "dry_serious", roomCount: 4, minutesPerRoom: 10,
  }, "ip-1"));
  const tokens: Record<string, string> = { Liam: created.token };
  for (const n of NAMES.slice(1)) tokens[n] = must(await game.join(d, created.code, n)).token;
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
  it("asks for rooms when the host describes their own", async () => {
    const { d } = setup();
    let asked = "";
    d.rooms = async (description) => { asked = description; return { rooms: fallbackRooms(4) }; };
    const c = must(await game.createGame(d, { ...body, settingId: "custom", customSetting: "A frat house on game night" }, "ip"));
    expect(asked).toBe("A frat house on game night");
    expect(guestView(must(await game.view(d, c.code, c.token))).rooms).toHaveLength(4);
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

describe("writing in the background", () => {
  /** Deps whose model calls wait until the test calls settle(). */
  function deferred(attempt: typeof passing = passing) {
    let release = () => {};
    let gate = new Promise<void>((r) => { release = r; });
    const s = setup({ attempt: async (input: GenerationInput) => { await gate; return attempt(input); } });
    const pending: Promise<unknown>[] = [];
    s.d.defer = (p) => { pending.push(p); };
    const settle = async () => {
      release();
      await Promise.all(pending.splice(0));
      gate = new Promise<void>((r) => { release = r; });
    };
    return { ...s, settle };
  }

  it("answers straight away while the attempt runs, then moves to briefs", async () => {
    const { d, store, settle } = deferred();
    const l = await lobby(d);
    const v = guestView(must(await game.generate(d, l.code, l.tokens.Liam!)));
    expect(v.stage).toBe("generating");
    expect(v.generation.running).toBe(true);
    const g = (await store.gameByCode(l.code))!;
    expect((await store.generation(g.id, 1))?.status).toBe("running");

    await settle();
    expect(guestView(must(await game.view(d, l.code, l.tokens.Mike!))).stage).toBe("briefs");
    const row = (await store.generation(g.id, 1))!;
    expect(row).toMatchObject({ status: "passed", attempts: 1, lastError: null });
    expect(row.finishedAt).not.toBeNull();
  });

  it("refuses a second start while the background attempt runs", async () => {
    const { d } = deferred();
    const l = await lobby(d);
    must(await game.generate(d, l.code, l.tokens.Liam!));
    expect(await game.generate(d, l.code, l.tokens.Laura!)).toEqual({ ok: false, error: "busy" });
  });

  it("marks the run failed after the last attempt, with no story text in the row", async () => {
    const { d, store, settle } = deferred(failing);
    const l = await lobby(d);
    must(await game.generate(d, l.code, l.tokens.Liam!));
    await settle();
    const g = (await store.gameByCode(l.code))!;
    expect((await store.generation(g.id, 1))).toMatchObject({ status: "running", attempts: 1, lastError: "checks failed" });
    for (const who of ["Mike", "Laura"] as const) {
      must(await game.generate(d, l.code, l.tokens[who]!));
      await settle();
    }
    const row = (await store.generation(g.id, 1))!;
    expect(row).toMatchObject({ status: "failed", attempts: MAX_ATTEMPTS });
    expect(JSON.stringify(row)).not.toContain("Laura's clue");
    expect(guestView(must(await game.view(d, l.code, l.tokens.Liam!))).stage).toBe("lobby");

    // A second run gets its own row.
    must(await game.generate(d, l.code, l.tokens.Liam!));
    expect((await store.generation(g.id, 2))?.status).toBe("running");
  });

  it("records a thrown attempt as an error and lets a phone retry", async () => {
    let calls = 0;
    const flaky = async (input: GenerationInput) => {
      calls++;
      if (calls === 1) throw new Error("socket hang up");
      return passing(input);
    };
    const { d, store, settle } = deferred(flaky as typeof passing);
    const l = await lobby(d);
    must(await game.generate(d, l.code, l.tokens.Liam!));
    await settle();
    const g = (await store.gameByCode(l.code))!;
    expect((await store.generation(g.id, 1))?.lastError).toBe("error");
    expect(guestView(must(await game.view(d, l.code, l.tokens.Erin!))).generation.running).toBe(false);
    must(await game.generate(d, l.code, l.tokens.Erin!));
    await settle();
    expect((await store.generation(g.id, 1))).toMatchObject({ status: "passed", attempts: 2 });
  });
});

describe("what each phone sees", () => {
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
        for (let i = reached + 1; i < 4; i++) expect(text).not.toContain(`CLUE-${name}-${i}`);
        if (v.stage === "room") expect(text).toContain(name === "Tim" ? `TIP-${v.roomIndex}` : name === "Erin" ? `READ-${v.roomIndex}` : `CLUE-${name}-${v.roomIndex}`);
      }
      if (step < 5) must(await advance(d, l.code, l.tokens.Erin!)); // stop at voting
    }
    expect(new Set(stages)).toEqual(new Set(["briefs", "room", "voting"]));
  });

  it("shows the solution to everyone at the reveal", async () => {
    const { d } = setup();
    const l = await started(d);
    for (let i = 0; i < 5; i++) must(await advance(d, l.code, l.tokens.Erin!));
    must(await game.vote(d, l.code, l.tokens.Erin!, l.id("Tim")));
    const v = guestView(must(await advance(d, l.code, l.tokens.Erin!)));
    expect(v.stage).toBe("reveal");
    expect(v.reveal?.readAloud).toBe("SOLUTION-READ");
    expect(guestView(must(await game.view(d, l.code, l.tokens.Laura!))).reveal?.murderer.name).toBe("Tim");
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
    expect(guestView(must(await game.advance(d, l.code, l.tokens.Erin!, from))).stage).toBe("reveal");
  });

  it("the detective reveals only after sealing their own answer; the host can always", async () => {
    const { d } = setup();
    const l = await started(d);
    for (let i = 0; i < 5; i++) must(await advance(d, l.code, l.tokens.Erin!));
    expect(await advance(d, l.code, l.tokens.Erin!)).toEqual({ ok: false, error: "not_ready" });
    expect(guestView(must(await advance(d, l.code, l.tokens.Liam!))).stage).toBe("reveal");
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

    expect(await game.answerRejoin(d, l.code, l.tokens.Mike!, l.id("Laura"), true)).toEqual({ ok: false, error: "not_yours" });
    const erin = guestView(must(await game.view(d, l.code, l.tokens.Erin!)));
    expect(erin.rejoinRequests.map((g) => g.name)).toEqual(["Laura"]);
    must(await game.answerRejoin(d, l.code, l.tokens.Erin!, l.id("Laura"), true));

    const back = guestView(must(await game.view(d, l.code, pending)));
    expect(back.you.name).toBe("Laura");
    expect(back.stage).toBe("room");
    expect(JSON.stringify(back)).toContain("CLUE-Laura-0");
    expect(must(await game.view(d, l.code, l.tokens.Laura!)).auth).toBe("none");
  });

  it("a refused request leaves the guest's old token working", async () => {
    const { d } = setup();
    const l = await started(d);
    const pending = must(await game.requestRejoin(d, l.code, l.id("Laura"))).token;
    must(await game.answerRejoin(d, l.code, l.tokens.Liam!, l.id("Laura"), false));
    expect(must(await game.view(d, l.code, pending)).auth).toBe("none");
    expect(must(await game.view(d, l.code, l.tokens.Laura!)).auth).toBe("guest");
  });
});
