import { setDetective } from "@/server/game";
import { body, deps, guard, respond, tokenFrom } from "@/server/http";

export async function POST(req: Request, { params }: { params: { code: string } }) {
  return guard(async () => respond(await setDetective(deps(), params.code, tokenFrom(req), (await body(req)).guestId)));
}
