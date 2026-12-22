import { expect, it, vi } from "vitest";
import Account from "./page";
import { accountStatus } from "@/server/entitlements";
import { database } from "@/server/accounts";

vi.mock("./actions", () => ({ accountAction: vi.fn() }));
vi.mock("@/server/accounts", () => ({
  roomCode: () => "",
  accountsEnabled: () => true,
  currentUser: async () => ({ id: "viewer" }),
  database: vi.fn(),
}));
vi.mock("@/server/entitlements", () => ({ accountStatus: vi.fn() }));

it("starts both profile lists while the pass lookup is still pending", async () => {
  const requests: string[] = [];
  let finish!: () => void;
  vi.mocked(accountStatus).mockReturnValue(new Promise(resolve => { finish = () => resolve(null); }));
  const query = {
    select() { return this; }, eq() { return this; }, gte() { return this; },
    order() { return this; }, limit() { return Promise.resolve({ data: [] }); },
  };
  vi.mocked(database).mockReturnValue({
    from(table: string) { requests.push(table); return query; },
  } as unknown as ReturnType<typeof database>);
  const page = Account({ searchParams: Promise.resolve({}) });
  await new Promise(resolve => setTimeout(resolve, 0));
  const started = requests.slice();
  finish();
  await page;
  expect(started.sort()).toEqual(["events", "game_results"]);
});
