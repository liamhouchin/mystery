import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { zeroUsage } from "@/lib/engine/generate";
import type { Game } from "./types";
import { MemoryStore } from "./memory-store";
import { HostingDenied } from "./hosting";
import { FREE_CASE_ID, PASS_PRODUCT, adminEmails, enforcing, isBootstrapAdmin, lockedFor, type Status } from "./tiers";
import { completeTestCheckout, providerFor, testProvider, type VerifiedGrant } from "./payments";

const limits = { perCreatorPerDay: 50, perDay: 50 };
let n = 0;
function lobby(storyId?: string): Game {
  n++;
  return {
    id: "g" + n, code: "C" + n, stage: "lobby", roomIndex: 0, mystery: null, hostGuestId: "h", detectiveGuestId: null,
    murdererGuestId: null, roomStartedAt: null, version: 0, seatRevision: 0, creatorKey: "k" + n, createdAt: new Date().toISOString(),
    config: { storyId, victim: { name: "V", tie: "t" }, mood: "dry_serious", difficulty: "classic",
      setting: { id: "manor", name: "Manor", description: "" }, rooms: [], minutesPerRoom: 10 },
    gen: { run: 0, attempt: 0, startedAt: null, previous: null, failed: false, usage: zeroUsage(), log: [] },
  } as unknown as Game;
}
async function start(s: MemoryStore, g: Game, ready: boolean) {
  const patch = ready ? { stage: "briefs" } : { stage: "generating", gen: { ...g.gen, run: 1, startedAt: new Date().toISOString() } };
  return s.updateGame(g.id, 0, patch as never);
}
const denial = async (p: Promise<unknown>) => p.then(() => null, e => (e instanceof HostingDenied ? e.reason : Promise.reject(e)));

beforeEach(() => {
  vi.stubEnv("SUPABASE_URL", "https://local.invalid");
  vi.stubEnv("SUPABASE_SECRET_KEY", "stub");
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "stub");
});
afterEach(() => vi.unstubAllEnvs());

describe("accounts off", () => {
  it("never locks anyone out, whatever ENFORCE_PASSES says", async () => {
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("ENFORCE_PASSES", "true");
    expect(enforcing()).toBe(false);
    const s = new MemoryStore();
    for (const story of [undefined, FREE_CASE_ID, "a-will-at-midnight"]) {
      const g = lobby(story);
      expect(await s.insertGame(g, limits)).toBe(true);
      expect((await start(s, g, !!story))?.stage).toBeTruthy();
    }
  });
  it("shows nothing locked", () => {
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "");
    expect(lockedFor(["a", FREE_CASE_ID], enforcing(), null).locked).toEqual([]);
  });
});

describe("tiers on", () => {
  it("lets a stranger play the free case but not others", async () => {
    const s = new MemoryStore();
    expect(await s.insertGame(lobby(FREE_CASE_ID), limits)).toBe(true);
    expect(await denial(s.insertGame(lobby("a-will-at-midnight"), limits))).toBe("sign_in");
    expect(await denial(s.insertGame(lobby(), limits))).toBe("sign_in");
  });

  it("gives each account the free case once", async () => {
    const s = new MemoryStore();
    s.profiles.set("u1", {});
    const first = lobby(FREE_CASE_ID);
    await s.insertGame(first, limits, "u1");
    await start(s, first, true);
    expect(await denial(s.insertGame(lobby(FREE_CASE_ID), limits, "u1"))).toBe("pass_required");
  });

  it("rejects locked cases on the server, even from an existing lobby", async () => {
    const s = new MemoryStore();
    s.profiles.set("u1", {});
    expect(await denial(s.insertGame(lobby("a-will-at-midnight"), limits, "u1"))).toBe("pass_required");
    expect(await denial(s.insertGame(lobby(), limits, "u1"))).toBe("pass_required");
  });

  it("unlocks every case with a pass, and allows one written story per 7 days", async () => {
    const s = new MemoryStore();
    s.profiles.set("u1", { passEndsAt: Date.now() + 86_400_000 });
    for (const story of ["a-will-at-midnight", "the-midnight-seance", FREE_CASE_ID]) {
      const g = lobby(story);
      await s.insertGame(g, limits, "u1");
      await start(s, g, true);
    }
    const w1 = lobby(); await s.insertGame(w1, limits, "u1");
    expect((await start(s, w1, false))?.stage).toBe("generating");
    expect(await denial(s.insertGame(lobby(), limits, "u1"))).toBe("weekly_limit");
  });

  it("counts the weekly written story atomically across racing starts", async () => {
    const s = new MemoryStore();
    s.profiles.set("u1", { passEndsAt: Date.now() + 86_400_000 });
    const games = Array.from({ length: 5 }, () => lobby());
    for (const g of games) await s.insertGame(g, limits, "u1");
    const results = await Promise.all(games.map(g => denial(start(s, g, false))));
    expect(results.filter(r => r === null)).toHaveLength(1);
    expect(results.filter(r => r === "weekly_limit")).toHaveLength(4);
  });

  it("gives admins everything", async () => {
    const s = new MemoryStore();
    s.profiles.set("a", { admin: true });
    for (const story of ["a-will-at-midnight", undefined, undefined]) {
      const g = lobby(story);
      await s.insertGame(g, limits, "a");
      expect((await start(s, g, !!story))?.stage).toBeTruthy();
    }
  });

  it("an expired pass is no pass", async () => {
    const s = new MemoryStore();
    s.profiles.set("u1", { passEndsAt: Date.now() - 1000 });
    expect(await denial(s.insertGame(lobby("a-will-at-midnight"), limits, "u1"))).toBe("pass_required");
  });
});

describe("case picker gate", () => {
  const ids = [FREE_CASE_ID, "a-will-at-midnight", "the-midnight-seance"];
  const base: Status = { role: "player", freeUsed: false, passActive: false, passEnds: null,
    writtenUsed: 0, writtenLeft: 1, writtenAgainAt: null };
  it("locks all but the free case for a new account", () => {
    expect(lockedFor(ids, true, base).locked).toEqual(ids.slice(1));
    expect(lockedFor(ids, true, null).locked).toEqual(ids.slice(1));
  });
  it("locks the free case once used", () => expect(lockedFor(ids, true, { ...base, freeUsed: true }).locked).toEqual(ids));
  it("unlocks everything for pass holders and admins", () => {
    expect(lockedFor(ids, true, { ...base, passActive: true }).locked).toEqual([]);
    expect(lockedFor(ids, true, { ...base, role: "admin" }).writtenLocked).toBe(false);
  });
});

describe("admin bootstrap", () => {
  const env = { ADMIN_EMAILS: " Owner@Example.com, sis@example.com ,," };
  it("parses a comma list, case-insensitively", () => {
    expect([...adminEmails(env)]).toEqual(["owner@example.com", "sis@example.com"]);
  });
  it("requires a verified matching email", () => {
    expect(isBootstrapAdmin({ email: "OWNER@example.com", email_confirmed_at: "2026-01-01" }, env)).toBe(true);
    expect(isBootstrapAdmin({ email: "owner@example.com", email_confirmed_at: null }, env)).toBe(false);
    expect(isBootstrapAdmin({ email: "other@example.com", email_confirmed_at: "2026-01-01" }, env)).toBe(false);
    expect(isBootstrapAdmin({ email: "owner@example.com", email_confirmed_at: "x" }, {})).toBe(false);
  });
});

describe("test payments", () => {
  const uuid = "123e4567-e89b-12d3-a456-426614174000";
  const seen = new Map<string, VerifiedGrant>();
  const grant = async (g: VerifiedGrant) => {
    const created = !seen.has(g.checkoutId);
    seen.set(g.checkoutId, g);
    return { created, mine: true };
  };
  it("only exists when PAYMENTS_MODE=test", () => {
    expect(providerFor({})).toBeNull();
    expect(providerFor({ PAYMENTS_MODE: "test" })).toBe(testProvider);
    expect(providerFor({ PAYMENTS_MODE: "test", VERCEL_ENV: "production" })).toBeNull();
    expect(providerFor({ PAYMENTS_MODE: "test", VERCEL_ENV: "preview" })).toBe(testProvider);
    expect(providerFor({ PAYMENTS_MODE: "live" })).toBeNull(); // Stripe not plugged in yet
  });
  it("disables test grants on standalone production builds", async () => {
    const env = { PAYMENTS_MODE: "test", NODE_ENV: "production" };
    expect(providerFor(env)).toBeNull();
    expect(await completeTestCheckout(env, "u1", uuid, grant)).toBe("refused");
    expect(providerFor({ ...env, VERCEL_ENV: "preview" })).toBe(testProvider);
  });
  it("sends the buyer to the local test page", async () => {
    expect(await testProvider.createCheckout({ id: "u" }, PASS_PRODUCT)).toMatch(/^\/account\/checkout\?product=pass-7d&c=/);
  });
  it("grants a 7-day pass once, however many times it is pressed", async () => {
    const env = { PAYMENTS_MODE: "test" };
    expect(await completeTestCheckout({ ...env, VERCEL_ENV: "production" }, "u1", uuid, grant)).toBe("refused");
    expect(await completeTestCheckout(env, "u1", uuid, grant)).toBe("granted");
    expect(await completeTestCheckout(env, "u1", uuid, grant)).toBe("already");
    expect(seen.size).toBe(1);
    expect([...seen.values()][0]).toMatchObject({ provider: "test", days: 7, profileId: "u1" });
  });
  it("is refused outside test mode, when signed out, or with a bad id", async () => {
    const spy = vi.fn(grant);
    expect(await completeTestCheckout({}, "u1", uuid, spy)).toBe("refused");
    expect(await completeTestCheckout({ PAYMENTS_MODE: "live" }, "u1", uuid, spy)).toBe("refused");
    expect(await completeTestCheckout({ PAYMENTS_MODE: "test" }, null, uuid, spy)).toBe("refused");
    expect(await completeTestCheckout({ PAYMENTS_MODE: "test" }, "u1", "../x", spy)).toBe("refused");
    expect(await completeTestCheckout({ PAYMENTS_MODE: "test" }, "u1", "-".repeat(36), spy)).toBe("refused");
    expect(spy).not.toHaveBeenCalled();
  });
  it("does not hand one buyer's pass to another", async () => {
    const other = async () => ({ created: false, mine: false });
    expect(await completeTestCheckout({ PAYMENTS_MODE: "test" }, "u2", uuid, other)).toBe("refused");
  });
});
