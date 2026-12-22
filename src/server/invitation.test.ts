import { existsSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { PRESETS } from "@/lib/engine/settings";
import { BRAND } from "@/lib/brand";
import { invitation } from "./invitation";

const store = vi.hoisted(() => ({ eventByCode: vi.fn(), gameByCode: vi.fn() }));
vi.mock("./http", () => ({ deps: () => ({ store }) }));

it.each(PRESETS)("uses only public preset details for $id card links", async ({ id }) => {
  store.eventByCode.mockResolvedValueOnce({ setup: { settingId: id }, venue: "Private address", host: "Private name" });
  const meta = await invitation("event", "abcdefgh");
  expect(store.eventByCode).toHaveBeenCalledWith("ABCDEFGH");
  expect(JSON.stringify(meta)).not.toContain("Private");
  expect(meta.openGraph).toMatchObject({ images: [{ url: BRAND.origin + "/og/" + id + ".jpg" }] });
  expect(existsSync("public/og/" + id + ".jpg")).toBe(true);
});

it("keeps the join preview independent of the story and uses a fallback when unavailable", async () => {
  store.gameByCode.mockResolvedValueOnce({ config: { setting: { id: "castle", name: "Private" } } });
  const game = await invitation("game", "ABCDEF");
  expect(game.twitter).toMatchObject({ images: [{ url: BRAND.origin + "/og/castle.jpg" }] });
  expect(JSON.stringify(game)).not.toContain("Private");
  store.gameByCode.mockRejectedValueOnce(new Error("unavailable"));
  expect((await invitation("game", "ABCDEF")).openGraph).toMatchObject({
    images: [{ url: BRAND.origin + "/og/invite.jpg" }],
  });
});
