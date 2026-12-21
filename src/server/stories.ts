import { randomInt } from "node:crypto";
import { MysterySchema } from "@/lib/engine/schema";
import { validateMystery } from "@/lib/engine/validate";
import four from "@/content/stories/empty-vintage-4.json";
import five from "@/content/stories/empty-vintage-5.json";
import six from "@/content/stories/empty-vintage-6.json";
import seven from "@/content/stories/empty-vintage-7.json";
import eight from "@/content/stories/empty-vintage-8.json";
import type { GameConfig, Guest } from "./types";

const files = [four, five, six, seven, eight];
export function storyById(id: string, size = 4) {
  if (process.env.NODE_ENV === "production" && process.env.PREVIEW_STORIES !== "true") return;
  return files.find(f => f.id === id && f.mystery.characters.length === size);
}

// Explicit allowlist. The solution, cast and token assignments never enter setup.
export function catalog() {
  return files.filter(f => f === storyById(f.id)).map(({ id, title, teaser, settingId }) =>
    ({ id, title, teaser, settingId }));
}

export function castStory(config: GameConfig, guests: Guest[], detective: Guest) {
  const file = storyById(config.storyId!, guests.length);
  if (!file) return null;
  const pool = guests.filter(g => g.id !== detective.id);
  const seats = new Map<string, Guest>();
  for (const c of file.mystery.characters) {
    seats.set(c.guest, c.kind === "detective" ? detective : pool.splice(randomInt(pool.length), 1)[0]!);
  }
  const murderer = seats.get(file.mystery.solution.murderer)!;
  const mystery = MysterySchema.parse(JSON.parse(JSON.stringify(file.mystery), (_, value) =>
    typeof value === "string" ? value.replace(/\{\{p[1-8]\}\}/g, token => seats.get(token)!.name) : value));
  const failures = validateMystery(mystery, {
    ...config, guests: guests.map(g => g.name), detective: detective.name, murderer: murderer.name,
  });
  if (failures.length) return null;
  return { mystery, murdererGuestId: murderer.id };
}
