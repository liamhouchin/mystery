import { television } from "@/server/game";
import { deps, guard, respond } from "@/server/http";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  return guard(async () => respond(await television(deps(), (await params).code)));
}
