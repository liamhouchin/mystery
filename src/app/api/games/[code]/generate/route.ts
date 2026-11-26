import { generate } from "@/server/game";
import { deps, guard, respond, tokenFrom } from "@/server/http";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

// One model call takes two to four minutes.
export const maxDuration = 300;

/** Runs one attempt at writing the mystery. Phones call again until it is done. */
export async function POST(req: Request, { params }: { params: { code: string } }) {
  return guard(async () => respond(await generate(deps(), params.code, tokenFrom(req))));
}
