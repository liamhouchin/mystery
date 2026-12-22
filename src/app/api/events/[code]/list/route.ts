import { accountId } from "@/server/accounts";
import { makeList } from "@/server/events";
import { body, deps, guard, respond, tokenFrom } from "@/server/http";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

/** The host makes or remakes a ready-made party's guest list. */
export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  return guard(async () => respond(await makeList(deps(), (await params).code, tokenFrom(req), await body(req), await accountId(req))));
}
