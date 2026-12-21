import { getSelfie, setAppearance } from "@/server/game";
import { body, deps, guard, respond, tokenFrom } from "@/server/http";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const id = new URL(req.url).searchParams.get("selfie") ?? "";
  return guard(async () => respond(await getSelfie(deps(), (await params).code, tokenFrom(req), id)));
}

export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  if (Number(req.headers.get("content-length")) > 140000) return respond({ ok: false, error: "bad_request" });
  return guard(async () => respond(await setAppearance(deps(), (await params).code, tokenFrom(req), await body(req))));
}
