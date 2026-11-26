import { join } from "@/server/game";
import { body, deps, guard, respond } from "@/server/http";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export async function POST(req: Request, { params }: { params: { code: string } }) {
  return guard(async () => respond(await join(deps(), params.code, (await body(req)).name)));
}
