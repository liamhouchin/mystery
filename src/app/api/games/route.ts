import { createGame } from "@/server/game";
import { body, creatorKey, deps, guard, respond } from "@/server/http";

/** The host sets up a gathering. Returns its code and the host's token. */
export async function POST(req: Request) {
  return guard(async () => respond(await createGame(deps(), await body(req), creatorKey(req))));
}
