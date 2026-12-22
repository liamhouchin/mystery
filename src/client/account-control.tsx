import Link from "next/link";
import type { AccountControlState } from "@/lib/account-control";

/** "Sign in" when signed out, an initial in a circle plus "Profile" when signed in. Nothing if accounts are off. */
export function AccountControlView({ state }: { state: AccountControlState }) {
  if (state.kind === "hidden") return null;
  if (state.kind === "signed-out") return <Link href="/account" className="account-control">Sign in</Link>;
  return (
    <Link href="/account" className="account-control">
      <span aria-hidden="true" className="account-initial">{state.initial}</span>
      <span className="account-label">Profile</span>
    </Link>
  );
}
