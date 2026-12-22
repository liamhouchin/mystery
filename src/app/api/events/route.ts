import { accountId } from "@/server/accounts";
import { createEvent } from "@/server/events";
import { body, creatorKey, deps, guard, respond } from "@/server/http";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

/** The host plans a party. Returns its code and the host's token. A signed-in host's party is saved to their account. */
export async function POST(req: Request) {
  return guard(async () => respond(await createEvent(deps(), await body(req), creatorKey(req), await accountId(req))));
}
