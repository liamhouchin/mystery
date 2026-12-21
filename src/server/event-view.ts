import { presetById } from "@/lib/engine/settings";
import { SETTING_TEASERS } from "@/lib/teasers";
import { storyById } from "./stories";
import type { PlannedEvent, Rsvp, RsvpAnswer } from "./types";

/**
 * What a phone may see of a planned party. Everything returned to a browser
 * goes through here. Never include token hashes, the creator key, surnames or
 * anything from the case beyond its title and teaser.
 */

export type EventViewer = { role: "host" } | { role: "guest"; name: string; answer: RsvpAnswer } | { role: "visitor" };

export type EventView = {
  code: string;
  title: string;
  host: string;
  startsAt: string;
  timeZone: string;
  venue: string;
  notes: string;
  premise: { title: string; teaser: string; setting: string; settingId: string; ready: boolean };
  status: "planned" | "cancelled" | "started" | "ended";
  /** The game code, once the host has started it and until it expires. */
  game: string | null;
  rsvps: { name: string; answer: RsvpAnswer }[];
  counts: Record<RsvpAnswer, number>;
  you: EventViewer;
};

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? "";

export function premiseOf(event: PlannedEvent) {
  const preset = presetById(event.setup.settingId);
  const setting = preset?.name ?? "";
  const story = event.setup.storyId ? storyById(event.setup.storyId) : undefined;
  const settingId = preset?.id ?? "manor";
  if (story) return { title: story.title, teaser: story.teaser, setting, settingId, ready: true };
  return { title: setting, teaser: SETTING_TEASERS[settingId] ?? "", setting, settingId, ready: false };
}

export function statusOf(event: PlannedEvent): EventView["status"] {
  if (event.status === "cancelled") return "cancelled";
  if (event.gameCode) return event.gameId ? "started" : "ended";
  return "planned";
}

export function buildEventView(event: PlannedEvent, rsvps: Rsvp[], viewer: EventViewer): EventView {
  const status = statusOf(event);
  const counts = { going: 0, maybe: 0, no: 0 };
  for (const r of rsvps) counts[r.answer]++;
  return {
    code: event.code,
    title: event.title,
    host: firstName(event.hostName),
    startsAt: event.startsAt,
    timeZone: event.timeZone,
    venue: event.venue,
    notes: event.notes,
    premise: premiseOf(event),
    status,
    game: status === "started" ? event.gameCode : null,
    rsvps: rsvps.map(r => ({ name: firstName(r.name), answer: r.answer })),
    counts,
    you: viewer.role === "guest" ? { role: "guest", name: firstName(viewer.name), answer: viewer.answer } : viewer,
  };
}
