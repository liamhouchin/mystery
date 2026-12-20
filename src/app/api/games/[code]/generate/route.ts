import { afterResponse } from "@/server/background";
import { generate } from "@/server/game";
import { deps, guard, respond, tokenFrom } from "@/server/http";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

// One model call takes two to four minutes. The response goes back at once;
// the call keeps this function alive in the background until it finishes.
export const maxDuration = 300;

/** Starts one attempt at writing the mystery and returns straight away. */
export async function POST(req: Request, { params }: { params: { code: string } }) {
  return guard(async () => respond(await generate({ ...deps(), defer: afterResponse }, params.code, tokenFrom(req))));
}
