import { currentUser, linkSeat } from "@/server/accounts";
import { startEvent } from "@/server/events";
import { creatorKey, deps, guard, respond, tokenFrom } from "@/server/http";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

/** Opens (or reopens) the game lobby for this party. Safe to call twice. */
export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  return guard(async () => {
    const user = await currentUser();
    const result = await startEvent(deps(), (await params).code, tokenFrom(req), creatorKey(req), user?.id);
    if (result.ok && user) await linkSeat(result.value.code, result.value.token, user.id).catch(() => false);
    return respond(result);
  });
}
