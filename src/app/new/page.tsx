import { currentUser } from "@/server/accounts";
import { accountStatus } from "@/server/entitlements";
import { catalog } from "@/server/stories";
import { enforcing, lockedFor } from "@/server/tiers";
import { AccountSlot } from "../account-slot";
import NewGame from "./setup";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const stories = catalog();
  const on = enforcing();
  const user = on ? await currentUser().catch(() => null) : null;
  const status = user ? await accountStatus(user.id) : null;
  // Display only. The server re-checks every case when the game is created and started.
  const gate = lockedFor(stories.map(s => s.id), on, status);
  return <NewGame stories={stories} plan={(await searchParams).plan === "1"} gate={gate} account={<AccountSlot />} />;
}
