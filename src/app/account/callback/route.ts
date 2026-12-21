import { cookies } from "next/headers";
import { roomCode } from "@/server/accounts";
import { accountsEnabled, authClient, signIn } from "@/server/accounts";
import { redirect } from "next/navigation";

export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("code");
  if (accountsEnabled() && code) {
    const { data } = await (await authClient()).exchangeCodeForSession(code);
    if (data.session && await signIn(data.session)) redirect("/account?room=" + roomCode((await cookies()).get("account-return")?.value));
  }
  redirect("/account?problem=1");
}
