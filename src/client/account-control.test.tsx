import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { accountControlState } from "@/lib/account-control";
import { AccountControlView } from "./account-control";

const html = (enabled: boolean, user: { email?: string | null } | null) =>
  renderToStaticMarkup(<AccountControlView state={accountControlState(enabled, user)} />);

describe("account control", () => {
  it("is hidden when accounts are disabled, even with a user", () => {
    expect(html(false, null)).toBe("");
    expect(html(false, { email: "a@b.co" })).toBe("");
  });
  it("offers Sign in when signed out", () => {
    const out = html(true, null);
    expect(out).toContain('href="/account"');
    expect(out).toContain("Sign in");
    expect(out).not.toContain("Profile");
  });
  it("shows the initial and Profile when signed in", () => {
    const out = html(true, { email: "liam@example.com" });
    expect(out).toContain('href="/account"');
    expect(out).toContain(">L<");
    expect(out).toContain("Profile");
    expect(out).not.toContain("liam@example.com");
  });
  it("falls back to P without a usable email", () => {
    expect(accountControlState(true, { email: null })).toEqual({ kind: "signed-in", initial: "P" });
    expect(accountControlState(true, { email: "+1@x" })).toEqual({ kind: "signed-in", initial: "P" });
  });
  it("is never used on play screens", () => {
    const files = (dir: string): string[] => readdirSync(dir).flatMap(f =>
      statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : /\.tsx?$/.test(f) && !/\.test\./.test(f) ? [join(dir, f)] : []);
    for (const f of [...files("src/app/g"), ...files("src/client/screens")])
      expect(readFileSync(f, "utf8"), f).not.toMatch(/account-slot|account-control/);
  });
});
