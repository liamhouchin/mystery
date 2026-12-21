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
