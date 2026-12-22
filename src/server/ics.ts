import type { EventView } from "./event-view";

/** A calendar file for one planned party. Built from the public view, so it can't hold more than the page. */

const stamp = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "");
// Any line break (CR, NEL, LS, PS) would start a new calendar line, so each becomes an escaped newline; other control characters go.
const text = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r\n|[\r\n\u0085\u2028\u2029]/g, "\\n")
  .replace(/[\u0000-\u001f\u007f-\u009f]/g, "").replace(/[,;]/g, m => "\\" + m);

/** Lines longer than 75 octets continue on the next line after a space (RFC 5545). */
function fold(line: string) {
  const out: string[] = [];
  let current = "";
  for (const ch of line) {
    if (Buffer.byteLength(current + ch) > (out.length ? 74 : 75)) {
      out.push(current);
      current = "";
    }
    current += ch;
  }
  out.push(current);
  return out.join("\r\n ");
}

export const PARTY_HOURS = 3;

export function calendarFile(view: EventView, url: string, uid: string, now: Date) {
  const start = Date.parse(view.startsAt);
  const description = [view.premise.title, view.premise.teaser, view.notes, url].filter(Boolean).join("\n\n");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//party//planner//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${stamp(now.toISOString())}`,
    `DTSTART:${stamp(view.startsAt)}`,
    `DTEND:${stamp(new Date(start + PARTY_HOURS * 3_600_000).toISOString())}`,
    `SUMMARY:${text(view.title)}`,
    `DESCRIPTION:${text(description)}`,
    ...(view.venue ? [`LOCATION:${text(view.venue)}`] : []),
    `URL:${url}`,
    `STATUS:${view.status === "cancelled" ? "CANCELLED" : "CONFIRMED"}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}
