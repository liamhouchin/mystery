import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

// Every export of a "use server" file is a public endpoint. Each must check for an admin first,
// and helpers must live elsewhere.
it("exports only actions that check for an admin", () => {
  const source = readFileSync("src/app/admin/actions.ts", "utf8");
  const parts = source.split(/^export async function /m).slice(1);
  expect(parts.length).toBeGreaterThan(0);
  for (const part of parts) {
    const name = part.slice(0, part.indexOf("("));
    expect(part.slice(0, 400), `${name} must call requireAdmin first`).toMatch(/await requireAdmin\(\)/);
  }
  expect(source).not.toMatch(/export (async )?function requireAdmin/);
});
