import { rememberSeat } from "@/server/accounts";
import { join } from "@/server/game";
import { body, deps, guard, respond, tokenFrom } from "@/server/http";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  return guard(async () => {
    const result = await join(deps(), (await params).code, (await body(req)).name, tokenFrom(req));
    if (result.ok) await rememberSeat((await params).code.toUpperCase(), result.value.token);
    return respond(result);
  });
}
