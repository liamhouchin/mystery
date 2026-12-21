"use server";

import { redirect } from "next/navigation";
import { currentUser } from "@/server/accounts";
import { grantCheckout } from "@/server/entitlements";
import { completeTestCheckout } from "@/server/payments";

/** Test checkout only. Refused unless PAYMENTS_MODE=test and someone is signed in. */
export async function testCheckout(form: FormData) {
  const user = await currentUser();
  const result = await completeTestCheckout(process.env, user?.id ?? null, form.get("c"), grantCheckout)
    .catch(() => "refused" as const);
  redirect(result === "refused" ? "/account?problem=1" : "/account?bought=1");
}
