import { accountId } from "@/server/accounts";
import { editEvent } from "@/server/events";
import { body, deps, guard, respond, tokenFrom } from "@/server/http";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  return guard(async () => respond(await editEvent(deps(), (await params).code, tokenFrom(req), await body(req), await accountId(req))));
}
