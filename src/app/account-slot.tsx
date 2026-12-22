import { Suspense } from "react";
import { AccountControlView } from "@/client/account-control";
import { accountControlState } from "@/lib/account-control";
import { accountsEnabled, currentUser } from "@/server/accounts";

async function Control() {
  const user = await currentUser().catch(() => null);
  return <AccountControlView state={accountControlState(true, user)} />;
}

/**
 * The account control for pre-game page headers. Read from the auth cookie on the server,
 * streamed in so it never holds the page back. Not used on /g/*, where play screens stay clean.
 */
export function AccountSlot() {
  if (!accountsEnabled()) return null;
  return <Suspense fallback={null}><Control /></Suspense>;
}
