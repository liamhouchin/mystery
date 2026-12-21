import { catalog } from "@/server/stories";
import NewGame from "./setup";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  return <NewGame stories={catalog()} plan={(await searchParams).plan === "1"} />;
}
