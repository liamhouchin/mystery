import { requestRejoin } from "@/server/game";
import { body, deps, guard, respond } from "@/server/http";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

/** A guest who lost their page asks to come back in. Returns a token that works once approved. */
export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  return guard(async () => respond(await requestRejoin(deps(), (await params).code, (await body(req)).guestId)));
}
