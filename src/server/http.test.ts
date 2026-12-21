import { afterEach, expect, it, vi } from "vitest";
import { POST } from "@/app/api/games/route";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it("reports missing production storage without creating an ephemeral lobby", async () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("SUPABASE_URL", "");
  vi.stubEnv("SUPABASE_SECRET_KEY", "");
  vi.spyOn(console, "error").mockImplementation(() => {});
  const response = await POST(new Request("http://localhost/api/games", { method: "POST" }));
  expect(response.status).toBe(503);
  expect(await response.json()).toMatchObject({ error: "storage_unavailable" });
});

it("keys creator buckets with a server-only secret", async () => {
  const { creatorKey } = await import("./http");
  const req = new Request("https://local/", { headers: { "x-forwarded-for": "192.0.2.1" } });
  vi.stubEnv("CREATOR_HMAC_SECRET", "first");
  const a = creatorKey(req);
  expect(creatorKey(req)).toBe(a);
  vi.stubEnv("CREATOR_HMAC_SECRET", "second");
  expect(creatorKey(req)).not.toBe(a);
});

it("expires seat cookies after seven days", async () => {
  const { setToken } = await import("@/client/api");
  vi.stubGlobal("document", { cookie: "" });
  vi.stubGlobal("location", { protocol: "https:" });
  try {
    setToken("ABCDEF", "sample");
    expect(document.cookie).toContain("max-age=604800;");
  } finally {
    vi.unstubAllGlobals();
  }
});
