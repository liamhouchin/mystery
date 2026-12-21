"use server";

import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { currentUser, database } from "@/server/accounts";

export async function requireAdmin() {
  const user = await currentUser();
  if (!user) notFound();
  const { data } = await database().from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (data?.role !== "admin") notFound();
  return user.id;
}

export async function pause(form: FormData) {
  await requireAdmin();
  const { error } = await database().from("host_settings")
    .update({ paused: form.get("paused") === "yes" }).eq("singleton", true);
  if (error) throw Error("Could not update the writing switch");
  revalidatePath("/admin");
}

export type Lookup = { email: string; found: boolean; active: boolean; message: string };

export async function managePass(_: Lookup, form: FormData): Promise<Lookup> {
  const admin = await requireAdmin();
  const email = String(form.get("email") ?? "").trim();
  const empty = { email, found: false, active: false };
  if (!z.string().email().max(254).safeParse(email).success) return { ...empty, message: "Enter an email address." };
  const db = database();
  const { data: id, error } = await db.rpc("find_profile", { address: email });
  if (!id || error) return { ...empty, message: error ? "Search unavailable." : "No account found." };
  const intent = form.get("intent");
  const now = new Date();
  let message = "";
  if (intent === "give") {
    const result = await db.from("passes").insert({ profile_id: id, source: "comp", granted_by: admin,
      ends_at: new Date(now.getTime() + 7 * 86400000).toISOString() });
    message = result.error ? "Could not grant a pass." : "Pass granted for seven days.";
  } else if (intent === "remove") {
    const result = await db.from("passes").update({ revoked_at: now.toISOString() })
      .eq("profile_id", id).eq("source", "comp").is("revoked_at", null);
    message = result.error ? "Could not remove the pass." : "Free access removed.";
  }
  const result = await db.from("passes").select("id").eq("profile_id", id).is("revoked_at", null)
    .lte("starts_at", now.toISOString()).or("ends_at.is.null,ends_at.gt." + now.toISOString()).limit(1);
  if (result.error) return { ...empty, message: "Pass status unavailable." };
  return { email, found: true, active: !!result.data?.length, message };
}
