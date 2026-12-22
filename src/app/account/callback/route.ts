import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { authProblem, callbackProblem, logAuthFailure } from "@/lib/auth-errors";
import { accountsEnabled, authClient, roomCode, signIn } from "@/server/accounts";

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const jar = await cookies();
  const room = roomCode(jar.get("account-return")?.value);
  const back = "/account?room=" + room;
  // Google or Supabase sent the person back with an error instead of a code.
  const failed = callbackProblem(params);
  if (failed) {
    logAuthFailure("callback", params.get("error_code") ?? params.get("error") ?? "unknown");
    redirect(back + "&problem=" + failed);
  }
  const code = params.get("code");
  if (accountsEnabled() && code) {
    const { data, error } = await (await authClient()).exchangeCodeForSession(code);
    if (error) logAuthFailure("exchange", error);
    if (data.session && await signIn(data.session)) redirect(back);
    redirect(back + "&problem=" + authProblem(error, "expired"));
  }
  redirect(back + "&problem=unknown");
}
