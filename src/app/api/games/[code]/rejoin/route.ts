import { requestRejoin } from "@/server/game";
import { body, deps, guard, respond } from "@/server/http";

/** A guest who lost their page asks to come back in. Returns a token that works once approved. */
export async function POST(req: Request, { params }: { params: { code: string } }) {
  return guard(async () => respond(await requestRejoin(deps(), params.code, (await body(req)).guestId)));
}
