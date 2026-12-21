import { database } from "./accounts";
import { WRITTEN_PER_WINDOW, type Status } from "./tiers";
import type { VerifiedGrant } from "./payments";

/** Thin wrappers over the SQL functions. All rules live in 0010_tiers.sql. */
export async function accountStatus(profileId: string): Promise<Status | null> {
  const { data, error } = await database().rpc("account_status", { account: profileId, weekly_limit: WRITTEN_PER_WINDOW });
  return error ? null : (data as Status | null);
}

export async function grantCheckout(g: VerifiedGrant) {
  const { data, error } = await database().rpc("grant_checkout", {
    account: g.profileId, checkout: g.checkoutId, provider: g.provider, days: g.days,
  });
  if (error) throw new Error("Could not record the purchase");
  return data as { created: boolean; mine: boolean };
}

export async function claimGrants(profileId: string, email: string, bootstrap: boolean) {
  const { error } = await database().rpc("claim_grants", { account: profileId, address: email, bootstrap });
  return !error;
}

export type AdminResult = "granted" | "pending" | "already" | "revoked" | "cancelled" | "self" | "last_admin"
  | "not_found" | "forbidden" | "bad_days" | "unavailable";

export async function adminRpc(name: "grant_admin" | "revoke_admin" | "grant_comp_pass", args: Record<string, unknown>) {
  const { data, error } = await database().rpc(name, args);
  return (error ? "unavailable" : data) as AdminResult;
}

export async function listAdmins() {
  const { data, error } = await database().rpc("list_admins");
  return error ? null : (data as { admins: { id: string; email: string }[]; pending: string[] });
}
