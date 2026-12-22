import { accountId } from "@/server/accounts";
import { cancelEvent } from "@/server/events";
import { deps, guard, respond, tokenFrom } from "@/server/http";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  return guard(async () => respond(await cancelEvent(deps(), (await params).code, tokenFrom(req), await accountId(req))));
}
