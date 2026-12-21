import { rememberSeat } from "@/server/accounts";
import { createGame } from "@/server/game";
import { body, creatorKey, deps, guard, respond } from "@/server/http";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

/** The host sets up a gathering. Returns its code and the host's token. */
export async function POST(req: Request) {
  return guard(async () => {
    const result = await createGame(deps(), await body(req), creatorKey(req));
    if (result.ok) await rememberSeat(result.value.code, result.value.token);
    return respond(result);
  });
}
