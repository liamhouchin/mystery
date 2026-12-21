"use server";

import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { currentUser, database } from "@/server/accounts";
import { adminRpc, type AdminResult } from "@/server/entitlements";
import { adminEmails } from "@/server/tiers";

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

export type Note = { message: string };
const MESSAGES: Record<AdminResult, string> = {
  granted: "Done.", pending: "Saved. It applies when they first sign in.", already: "Already set.",
  revoked: "Admin removed.", cancelled: "Pending admin cancelled.", self: "You can’t remove yourself.",
  last_admin: "There must be at least one admin.", not_found: "No such admin.", forbidden: "Not allowed.",
  bad_days: "Choose 1 to 365 days.", unavailable: "Unavailable. Try again.",
};
const address = (form: FormData) => {
  const email = z.string().trim().email().max(254).safeParse(form.get("email"));
  return email.success ? email.data.toLowerCase() : null;
};

export async function addAdmin(_: Note, form: FormData): Promise<Note> {
  const actor = await requireAdmin();
  const email = address(form);
  if (!email) return { message: "Enter an email address." };
  const result = await adminRpc("grant_admin", { actor, address: email });
  revalidatePath("/admin");
  return { message: result === "granted" ? "Admin added." : MESSAGES[result] };
}

export async function removeAdmin(_: Note, form: FormData): Promise<Note> {
  const actor = await requireAdmin();
  const email = address(form);
  if (!email) return { message: "Enter an email address." };
  if (adminEmails().has(email)) return { message: "Listed in ADMIN_EMAILS. Remove it there." };
  const result = await adminRpc("revoke_admin", { actor, address: email });
  revalidatePath("/admin");
  return { message: MESSAGES[result] };
}

export async function compPass(_: Note, form: FormData): Promise<Note> {
  const actor = await requireAdmin();
  const email = address(form);
  const days = Number(form.get("days") || 7);
  if (!email) return { message: "Enter an email address." };
  if (!Number.isInteger(days)) return { message: MESSAGES.bad_days };
  const result = await adminRpc("grant_comp_pass", { actor, address: email, days });
  return { message: result === "granted" ? `Pass granted for ${days} days.` : MESSAGES[result] };
}
