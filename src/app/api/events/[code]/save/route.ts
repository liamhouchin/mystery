import { accountId } from "@/server/accounts";
import { saveToAccount } from "@/server/events";
import { deps, guard, respond, tokenFrom } from "@/server/http";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

/** Saves the party to the signed-in host's account. */
export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  return guard(async () => respond(await saveToAccount(deps(), (await params).code, tokenFrom(req), await accountId(req))));
}
