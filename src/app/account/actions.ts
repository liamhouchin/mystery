"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { authProblem, logAuthFailure } from "@/lib/auth-errors";
import { accountsEnabled, authClient, currentUser, database, linkSeat, roomCode, signIn } from "@/server/accounts";

export async function accountAction(form: FormData) {
  if (!accountsEnabled()) redirect("/account");
  const jar = await cookies();
  const intent = form.get("intent");
  const room = roomCode(form.get("room"));
  const back = "/account?room=" + room;
  const problem = back + "&problem=unknown";
  if (intent === "signout" || intent === "delete") {
    if (intent === "delete") {
      const user = await currentUser();
      if (!user || form.get("confirm") !== "yes" || (await database().auth.admin.deleteUser(user.id)).error)
        redirect(problem);
    }
    jar.delete("account-session");
    redirect("/");
  }
  if (intent === "save") {
    const user = await currentUser();
    const token = jar.get("mystery_" + room)?.value;
    if (!user || !room || !token || !await linkSeat(room, token, user.id)) redirect(problem);
    redirect(back + "&saved=1");
  }
  const auth = await authClient();
  const opts = { path: "/", httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 600 } as const;
  if (intent === "google") {
    const origin = (await headers()).get("origin");
    if (!origin) redirect(problem);
    jar.set("account-return", room, opts);
    const { data, error } = await auth.signInWithOAuth({ provider: "google",
      options: { redirectTo: origin + "/account/callback", skipBrowserRedirect: true } });
    if (error || !data.url) {
      logAuthFailure("google", error);
      redirect(withProblem(back, authProblem(error)));
    }
    // The URL is built locally. Ask Supabase once whether Google is switched on, so a
    // disabled provider shows our message instead of a page of JSON.
    if (await providerOff(data.url)) redirect(withProblem(back, "provider_off"));
    redirect(data.url);
  }
  if (intent === "email") {
    const email = z.string().email().max(254).safeParse(form.get("email"));
    if (!email.success) redirect(withProblem(back, "bad_email"));
    const sent = await auth.signInWithOtp({ email: email.data });
    if (sent.error) {
      logAuthFailure("otp", sent.error);
      redirect(withProblem(back, authProblem(sent.error)));
    }
    jar.set("account-email", email.data, opts);
    redirect(back + "&verify=1");
  }
  const email = jar.get("account-email")?.value;
  const token = String(form.get("otp"));
  if (intent !== "verify" || !email) redirect(problem);
  if (!/^\d{8}$/.test(token)) redirect(back + "&verify=1&problem=bad_code");
  const { data, error } = await auth.verifyOtp({ email, token, type: "email" });
  if (error) logAuthFailure("verify", error);
  if (!data.session || !await signIn(data.session)) {
    redirect(back + "&verify=1&problem=" + authProblem(error, "bad_code"));
  }
  jar.delete("account-email");
  redirect(back);
}

const withProblem = (back: string, code: string) => back + "&problem=" + code;

/** True only when Supabase says the provider is disabled. Network trouble means "go ahead". */
async function providerOff(url: string) {
  try {
    const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(3000) });
    if (res.status < 400) return false;
    const body = (await res.json().catch(() => null)) as { error_code?: string; msg?: string } | null;
    logAuthFailure("google-probe", body?.error_code ?? res.status);
    return authProblem({ code: body?.error_code, message: body?.msg, status: res.status }) === "provider_off";
  } catch {
    return false;
  }
}
