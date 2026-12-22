import { notFound } from "next/navigation";
import { currentUser, database } from "./accounts";

/** Not in a "use server" file: everything exported from one is a public endpoint. */
export async function requireAdmin() {
  const user = await currentUser();
  if (!user) notFound();
  const { data } = await database().from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (data?.role !== "admin") notFound();
  return user.id;
}
