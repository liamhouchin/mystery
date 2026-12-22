import { accountId, linkSeat } from "@/server/accounts";
import { createGame } from "@/server/game";
import { body, creatorKey, deps, guard, respond } from "@/server/http";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

/** The host sets up a gathering. Returns its code and the host's token. */
export async function POST(req: Request) {
  return guard(async () => {
    const account = await accountId(req);
    const result = await createGame(deps(), await body(req), creatorKey(req), account ?? undefined);
    if (result.ok && account) {
      await linkSeat(result.value.code, result.value.token, account).catch(() => false);
    }
    return respond(result.ok ? { ok: true, value: { code: result.value.code, token: result.value.token } } : result);
  });
}
