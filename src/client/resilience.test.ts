import { afterEach, expect, it, vi } from "vitest";
import { api, getToken, setToken } from "./api";
import { pollGame } from "./poll-game";

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

it("retains a seat when browser cookie access is blocked", () => {
  const storage = new Map<string, string>();
  vi.stubGlobal("window", { localStorage: {
    getItem: (k: string) => storage.get(k), setItem: (k: string, v: string) => storage.set(k, v),
  } });
  vi.stubGlobal("location", { protocol: "https:" });
  vi.stubGlobal("document", {
    get cookie(): string { throw new Error("blocked"); },
    set cookie(_v: string) { throw new Error("blocked"); },
  });
  setToken("ABCDEF", "seat");
  expect(getToken("ABCDEF")).toBe("seat");
});

it("does not treat an incomplete response as a new game view", async () => {
  vi.stubGlobal("fetch", async () => new Response("{"));
  expect(await api("/ABCDEF")).toMatchObject({ ok: false });
});

it("coalesces wakeups while polling and stops cleanly during a request", async () => {
  vi.useFakeTimers();
  const win = new EventTarget();
  vi.stubGlobal("window", win);
  vi.stubGlobal("document", Object.assign(new EventTarget(), { visibilityState: "visible" }));
  let finish!: () => void;
  const refresh = vi.fn(() => new Promise<void>(resolve => { finish = resolve; }));
  const stop = pollGame(refresh, { current: 0 });
  win.dispatchEvent(new Event("focus"));
  win.dispatchEvent(new Event("online"));
  expect(refresh).toHaveBeenCalledTimes(1);
  finish();
  await vi.advanceTimersByTimeAsync(3000);
  expect(refresh).toHaveBeenCalledTimes(2);
  stop();
  finish();
  await vi.advanceTimersByTimeAsync(15000);
  expect(refresh).toHaveBeenCalledTimes(2);
  expect(vi.getTimerCount()).toBe(0);
});

it("keeps pending seats and party links in this tab when storage is denied", async () => {
  const { setPending, getPending } = await import("./api");
  const { setEventToken, getEventToken, setCardToken, getCardToken } = await import("./events");
  vi.stubGlobal("window", { get localStorage(): never { throw new Error("blocked"); } });
  setPending("ABCDEF", "pending");
  setEventToken("ABCDEFGH", "party");
  setCardToken("ABCDEFGH", "guest");
  expect(getPending("ABCDEF")).toBe("pending");
  expect(getEventToken("ABCDEFGH")).toBe("party");
  expect(getCardToken("ABCDEFGH")).toBe("guest");
  setPending("ABCDEF", null);
  expect(getPending("ABCDEF")).toBeNull();
});
