import { NextResponse } from "next/server";
import { eventView } from "@/server/events";
import { deps, guard, respond } from "@/server/http";
import { calendarFile } from "@/server/ics";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

/** An .ics file of the public details, made here; no calendar service involved. */
export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  return guard(async () => {
    const result = await eventView(deps(), (await params).code, null);
    if (!result.ok) return respond(result);
    const origin = new URL(req.url);
    const url = `${origin.origin}/e/${result.value.code}`;
    const file = calendarFile(result.value, url, `${result.value.code}@${origin.hostname}`, new Date());
    return new NextResponse(file, {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="party-${result.value.code}.ics"`,
        "Cache-Control": "no-store",
      },
    });
  });
}
