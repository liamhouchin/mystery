import { cookies } from "next/headers";
import { createClient, type Session } from "@supabase/supabase-js";
import { crossSite } from "./origin";
import { hashToken } from "./tokens";
import { isBootstrapAdmin } from "./tiers";

export function accountsEnabled() {
  return !!(process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY && process.env.SUPABASE_PUBLISHABLE_KEY);
}

export function database() {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

const options = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/" } as const;

// A new client per request. Persist only the PKCE verifier through the Google redirect.
export async function authClient() {
  const jar = await cookies();
  const verifier = "account-verifier";
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    auth: {
      flowType: "pkce", autoRefreshToken: false, detectSessionInUrl: false,
      storage: {
        getItem: key => key.endsWith("-code-verifier") ? jar.get(verifier)?.value ?? null : null,
        setItem: (key, value) => {
          if (key.endsWith("-code-verifier")) jar.set(verifier, value, { ...options, maxAge: 600 });
        },
        removeItem: key => { if (key.endsWith("-code-verifier")) jar.delete(verifier); },
      },
    },
  }).auth;
}

export async function signIn(session: Session) {
  const { error } = await database().from("profiles").upsert({ id: session.user.id }, { ignoreDuplicates: true });
  if (error) return false;
  // Verified email only. A failure here must not block sign-in; pending grants apply at the next one.
  const email = session.user.email;
  if (email && session.user.email_confirmed_at) {
    const claimed = await database().rpc("claim_grants", {
      account: session.user.id, address: email, bootstrap: isBootstrapAdmin(session.user),
    });
    if (claimed.error) console.warn("Could not apply account grants");
  }
  const jar = await cookies();
  jar.set("account-session", session.access_token, { ...options, maxAge: session.expires_in });
  return true;
}

export async function currentUser() {
  if (!accountsEnabled()) return null;
  const token = (await cookies()).get("account-session")?.value;
  if (!token) return null;
  const { data } = await database().auth.getUser(token);
  return data.user;
}

/** The signed-in user's id, or null. Never fails a request because Auth is down. */
export async function accountId(req?: Request): Promise<string | null> {
  // A write from another site is treated as signed out, whatever cookies the browser attached.
  if (req && crossSite(req)) return null;
  try {
    return (await currentUser())?.id ?? null;
  } catch {
    return null;
  }
}

export async function linkSeat(code: string, token: string, account: string) {
  const { data, error } = await database().rpc("link_seat", {
    room_code: code, digest: hashToken(token), account,
  });
  return !error && data === true;
}

// Saving history is optional. Never lose a newly issued seat if Auth is down.
export async function rememberSeat(code: string, token: string) {
  try {
    const user = await currentUser();
    if (user) await linkSeat(code, token, user.id);
  } catch {
    console.warn("Could not link account to seat");
  }
}

export function roomCode(value: unknown) {
  return typeof value === "string" && /^[A-Z2-9]{6}$/.test(value) ? value : "";
}
