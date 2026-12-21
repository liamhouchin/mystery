"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { accountsEnabled, authClient, currentUser, database, linkSeat, roomCode, signIn } from "@/server/accounts";

export async function accountAction(form: FormData) {
  if (!accountsEnabled()) redirect("/account");
  const jar = await cookies();
  const intent = form.get("intent");
  const room = roomCode(form.get("room"));
  const back = "/account?room=" + room;
  const problem = back + "&problem=1";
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
    const { data } = await auth.signInWithOAuth({ provider: "google",
      options: { redirectTo: origin + "/account/callback", skipBrowserRedirect: true } });
    redirect(data.url || problem);
  }
  if (intent === "email") {
    const email = z.string().email().max(254).safeParse(form.get("email"));
    if (!email.success || (await auth.signInWithOtp({ email: email.data })).error) redirect(problem);
    jar.set("account-email", email.data, opts);
    redirect(back + "&verify=1");
  }
  const email = jar.get("account-email")?.value;
  const token = String(form.get("otp"));
  if (intent !== "verify" || !email || !/^\d{6}$/.test(token)) redirect(problem);
  const { data } = await auth.verifyOtp({ email, token, type: "email" });
  if (!data.session || !await signIn(data.session)) redirect(back + "&verify=1&problem=1");
  jar.delete("account-email");
  redirect(back);
}
