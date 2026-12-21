import { presetById } from "@/lib/engine/settings";
import { SETTING_TEASERS } from "@/lib/teasers";
import { cardFor, storyById } from "./stories";
import type { ListAnswer, ListedGuest, PlannedEvent, Rsvp, RsvpAnswer } from "./types";

/**
 * What a phone may see of a planned party. Everything returned to a browser
 * goes through here. Never include token hashes, the creator key, surnames or
 * anything from the case beyond its title and teaser.
 */

/**
 * A guest's character card, sent ahead of the night. Every card has the same
 * fields, so the culprit's looks like anyone else's. Secrets, motives and who
 * did it arrive on the phone only when the game starts.
 */
export type CardView = {
  name: string;
  tagline: string;
  knows: string;
  wear: string;
  facts: string[];
  detective: boolean;
};

export type EventViewer =
  | { role: "host" }
  | { role: "guest"; name: string; answer: RsvpAnswer }
  | { role: "listed"; name: string; answer: ListAnswer; card: CardView | null }
  | { role: "visitor" };

/** Only the host sees this: the list with each guest's character and personal link. */
export type ManageView = {
  list: { id: string; name: string; answer: ListAnswer; isHost: boolean; isDetective: boolean; character: string; link: string | null }[];
  card: CardView | null;
  /** Group sizes the case is written for. */
  sizes: number[];
  /** Whether this phone holds the host link (rather than being signed in), so it can offer to copy it. */
  hasLink: boolean;
  /** Whether the party is saved to the signed-in host's account; null when nobody is signed in. */
  saved: boolean | null;
};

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
  /** A ready-made party's guest list by first name. Null when guests reply on the open form instead. */
  guestList: { name: string; answer: ListAnswer }[] | null;
  you: EventViewer;
  manage?: ManageView;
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

/** Ready-made parties use a guest list made by the host; custom ones keep the open reply form. */
export const usesGuestList = (event: PlannedEvent) => !!event.setup.storyId;

export function cardOf(event: PlannedEvent, list: ListedGuest[], row: ListedGuest): CardView | null {
  const card = event.setup.storyId ? cardFor(event.setup.storyId, list.length, row.seat) : undefined;
  if (!card) return null;
  return {
    name: `${firstName(row.name)} ${card.surname}`, tagline: card.tagline, knows: card.knows, wear: card.wear,
    facts: [...card.facts], detective: row.isDetective,
  };
}

export function buildEventView(event: PlannedEvent, rsvps: Rsvp[], viewer: EventViewer, list: ListedGuest[] = [], manage?: ManageView): EventView {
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
    guestList: usesGuestList(event) ? list.map(r => ({ name: firstName(r.name), answer: r.isHost ? "going" : r.answer })) : null,
    you: viewer.role === "guest" ? { role: "guest", name: firstName(viewer.name), answer: viewer.answer }
      : viewer.role === "listed" ? { ...viewer, name: firstName(viewer.name) } : viewer,
    ...(manage && { manage }),
  };
}
