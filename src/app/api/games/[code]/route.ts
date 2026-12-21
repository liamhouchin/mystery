import { view } from "@/server/game";
import { deps, guard, respond, tokenFrom } from "@/server/http";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

/** What this phone may see right now. Phones poll this every few seconds. */
export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  return guard(async () => respond(await view(deps(), (await params).code, tokenFrom(req))));
}
