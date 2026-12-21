/**
 * Dates for planned parties. Stored as a UTC instant plus the host's time zone;
 * shown in each viewer's own time. No date library: Intl is enough.
 */

export function isTimeZone(tz: unknown): tz is string {
  if (typeof tz !== "string" || !tz || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

function wallClock(tz: string, ms: number) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(new Date(ms));
  const get = (t: string) => Number(parts.find(p => p.type === t)?.value);
  return { y: get("year"), m: get("month"), d: get("day"), h: get("hour") % 24, min: get("minute"), s: get("second") };
}

const offsetAt = (tz: string, ms: number) => {
  const w = wallClock(tz, ms);
  return Date.UTC(w.y, w.m - 1, w.d, w.h, w.min, w.s) - Math.floor(ms / 1000) * 1000;
};

/** "2026-12-27" + "19:30" in "America/New_York" → ISO instant, or null if invalid. */
export function zonedToUtc(date: string, time: string, tz: string): string | null {
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const tm = /^(\d{2}):(\d{2})$/.exec(time);
  if (!dm || !tm || !isTimeZone(tz)) return null;
  const [y, m, d, h, min] = [dm[1], dm[2], dm[3], tm[1], tm[2]].map(Number) as [number, number, number, number, number];
  if (m < 1 || m > 12 || d < 1 || d > 31 || h > 23 || min > 59) return null;
  const naive = Date.UTC(y, m - 1, d, h, min);
  if (new Date(naive).getUTCDate() !== d) return null; // 31 February
  let t = naive - offsetAt(tz, naive);
  t = naive - offsetAt(tz, t); // second pass settles daylight-saving edges
  return new Date(t).toISOString();
}

/** The date and time inputs' values for an instant in a zone, for editing. */
export function localParts(iso: string, tz: string) {
  const w = wallClock(tz, Date.parse(iso));
  const p = (n: number) => String(n).padStart(2, "0");
  return { date: `${w.y}-${p(w.m)}-${p(w.d)}`, time: `${p(w.h)}:${p(w.min)}` };
}

/** "Sat, Dec 27, 7:30 PM EST". Leave tz empty for the viewer's own zone. */
export function formatWhen(iso: string, tz?: string, locale?: string) {
  return new Intl.DateTimeFormat(locale, {
    timeZone: tz, weekday: "short", month: "short", day: "numeric",
    hour: "numeric", minute: "2-digit", timeZoneName: "short",
  }).format(new Date(iso));
}

/** True when the viewer's clock would show a different time from the host's. */
export function differentClock(iso: string, hostTz: string, viewerTz: string) {
  const ms = Date.parse(iso);
  return offsetAt(hostTz, ms) !== offsetAt(viewerTz, ms);
}
