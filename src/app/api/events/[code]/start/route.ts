import { accountId, linkSeat } from "@/server/accounts";
import { startEvent } from "@/server/events";
import { creatorKey, deps, guard, respond, tokenFrom } from "@/server/http";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

/** Opens (or reopens) the game for this party. Safe to call twice. */
export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  return guard(async () => {
    const account = await accountId(req);
    const result = await startEvent(deps(), (await params).code, tokenFrom(req), creatorKey(req), account);
    if (result.ok && account) await linkSeat(result.value.code, result.value.token, account).catch(() => false);
    return respond(result);
  });
}
