import { answerRejoin } from "@/server/game";
import { body, deps, guard, respond, tokenFrom } from "@/server/http";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

/** The host or detective lets a guest back in, or refuses. */
export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  return guard(async () => {
    const b = await body(req);
    return respond(await answerRejoin(deps(), (await params).code, tokenFrom(req), b.requestId, b.approve));
  });
}
