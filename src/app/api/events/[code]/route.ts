import { accountId } from "@/server/accounts";
import { eventView } from "@/server/events";
import { deps, guard, respond, tokenFrom } from "@/server/http";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

type Params = { params: Promise<{ code: string }> };

/** The party page. The host and each guest see their own part; everyone else sees the public part. */
export async function GET(req: Request, { params }: Params) {
  return guard(async () => respond(await eventView(deps(), (await params).code, tokenFrom(req), await accountId())));
}
