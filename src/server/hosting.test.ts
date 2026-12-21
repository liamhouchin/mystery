import { afterEach, expect, it, vi } from "vitest";
import { SupabaseStore } from "./supabase-store";
import { guard, respond } from "./http";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it.each(["paused", "sign_in", "pass_required", "rate_limited"] as const)(
  "maps a denied atomic start to %s without a second update", async denied => {
    vi.stubEnv("ENFORCE_PASSES", "true");
    const fetchMock = vi.fn(async (url: string, init: RequestInit) => {
      expect(String(url)).toContain("/rpc/start_case");
      expect(JSON.parse(String(init.body))).toMatchObject({ enforce: true, expected_version: 3 });
      return Response.json({ denied });
    });
    vi.stubGlobal("fetch", fetchMock);
    const store = new SupabaseStore("https://local.invalid", "stub");
    const response = await guard(async () => respond({ ok: true,
      value: await store.updateGame("example", 3, { stage: "generating" }),
    }));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(await response.json()).toMatchObject({ error: denied });
  },
);
