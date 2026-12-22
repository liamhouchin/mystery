import { expect, it } from "vitest";
import { crossSite } from "./origin";

const req = (method: string, headers: Record<string, string>) => new Request("https://party.example/api/events", { method, headers });

it("treats a write from another site as cross-site", () => {
  expect(crossSite(req("POST", { origin: "https://evil.example", host: "party.example" }))).toBe(true);
  expect(crossSite(req("POST", { origin: "null", host: "party.example" }))).toBe(true);
  expect(crossSite(req("POST", { origin: "https://party.example", host: "party.example" }))).toBe(false);
  expect(crossSite(req("POST", { origin: "https://party.example", "x-forwarded-host": "party.example", host: "internal:3000" }))).toBe(false);
  expect(crossSite(req("POST", { "sec-fetch-site": "cross-site", host: "party.example" }))).toBe(true);
  expect(crossSite(req("POST", { host: "party.example" }))).toBe(false);
  expect(crossSite(req("GET", { origin: "https://evil.example", host: "party.example" }))).toBe(false);
});
