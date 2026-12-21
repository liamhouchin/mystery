/** One place for what each tier gets. Nothing here imports Next or the database. */

/** The ready-made case every account may host once for free. */
export const FREE_CASE_ID = "empty-vintage";
/** Written (AI) stories a pass allows in any rolling window. */
export const WRITTEN_PER_WINDOW = 1;
export const WINDOW_DAYS = 7;
/** The old per-day allowance. No longer enforced; kept so the number is not lost. */
export const LEGACY_WRITTEN_PER_DAY = 3;
export const PASS_DAYS = 7;
export const PASS_PRICE_USD = 10;
export const PASS_PRODUCT = { id: "pass-7d", days: PASS_DAYS, priceUsd: PASS_PRICE_USD } as const;
export type Product = typeof PASS_PRODUCT;

type Env = Record<string, string | undefined>;

export function accountsConfigured(env: Env = process.env) {
  return !!(env.SUPABASE_URL && env.SUPABASE_SECRET_KEY && env.SUPABASE_PUBLISHABLE_KEY);
}

/**
 * Tiers apply only when accounts exist, so a deployment without sign-in never locks anyone out.
 * ENFORCE_PASSES=false is the off switch once accounts are configured.
 */
export function enforcing(env: Env = process.env) {
  return accountsConfigured(env) && env.ENFORCE_PASSES !== "false";
}

/** Arguments every entitlement function in SQL takes. */
export function tierArgs(env: Env = process.env) {
  return { enforce: enforcing(env), free_case: FREE_CASE_ID, weekly_limit: WRITTEN_PER_WINDOW };
}

export function adminEmails(env: Env = process.env) {
  return new Set((env.ADMIN_EMAILS ?? "").split(",").map(e => e.trim().toLowerCase()).filter(Boolean));
}

/** Only a verified address in ADMIN_EMAILS bootstraps an admin. */
export function isBootstrapAdmin(user: { email?: string | null; email_confirmed_at?: string | null }, env: Env = process.env) {
  return !!user.email && !!user.email_confirmed_at && adminEmails(env).has(user.email.trim().toLowerCase());
}

export type Status = {
  role: "player" | "admin"; freeUsed: boolean; passActive: boolean; passEnds: string | null;
  writtenUsed: number; writtenLeft: number; writtenAgainAt: string | null;
};

export type Gate = { enforcing: boolean; signedIn: boolean; locked: string[]; writtenLocked: boolean };

/** What the case picker shows as locked. The server re-checks every start; this only drives the UI. */
export function lockedFor(ids: string[], on: boolean, status: Status | null): Gate {
  if (!on || status?.role === "admin" || status?.passActive)
    return { enforcing: on, signedIn: !!status, locked: [], writtenLocked: false };
  const freeGone = !!status?.freeUsed;
  return {
    enforcing: on, signedIn: !!status,
    locked: ids.filter(id => id !== FREE_CASE_ID || freeGone),
    writtenLocked: true,
  };
}
