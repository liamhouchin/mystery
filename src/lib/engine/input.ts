import { randomInt } from "node:crypto";
import { z } from "zod";

export const DIFFICULTIES = ["rookie", "classic", "expert"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const MOODS = ["dry_serious", "light_comedy", "unsettling"] as const;
export type Mood = (typeof MOODS)[number];

export const RoomSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/, "Room ids are lower case letters, digits and dashes"),
  name: z.string().trim().min(1).max(40),
  feature: z.string().trim().max(200).optional(),
  connections: z.array(
    z.object({ to: z.string(), via: z.string().trim().min(1).max(60) }),
  ),
});
export type Room = z.infer<typeof RoomSchema>;

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export const sharesVictimName = (guest: string, victim: string) =>
  same(guest, victim.trim().split(/\s+/)[0] ?? "");

export const GenerationInputSchema = z
  .object({
    victim: z.object({
      name: z.string().trim().min(1).max(60),
      tie: z.string().trim().min(3).max(200),
    }),
    mood: z.enum(MOODS),
    difficulty: z.enum(DIFFICULTIES).optional(),
    /** Where it happens: a ready-made setting, or one the host described. */
    setting: z.object({
      name: z.string().trim().min(1).max(60),
      description: z.string().trim().min(3).max(400),
    }),
    rooms: z.array(RoomSchema).min(3).max(5),
    minutesPerRoom: z.number().int().min(5).max(30),
    guests: z.array(z.string().trim().min(1).max(24)).min(4).max(8),
    detective: z.string(),
    murderer: z.string(),
  })
  .superRefine((v, ctx) => {
    const issue = (message: string) => ctx.addIssue({ code: "custom", message });

    v.guests.forEach((g, i) => {
      if (v.guests.findIndex((o) => same(o, g)) !== i) issue(`Two guests are called ${g}`);
      if (sharesVictimName(g, v.victim.name)) issue(`The victim shares a name with ${g}`);
    });
    if (!v.guests.includes(v.detective)) issue("The detective must be one of the guests");
    if (!v.guests.includes(v.murderer)) issue("The murderer must be one of the guests");
    if (v.detective === v.murderer) issue("The detective cannot be the murderer");

    const ids = v.rooms.map((r) => r.id);
    if (new Set(ids).size !== ids.length) issue("Room ids must be unique");
    v.rooms.forEach((r) =>
      r.connections.forEach((c) => {
        if (!ids.includes(c.to)) issue(`${r.name} connects to unknown room "${c.to}"`);
      }),
    );
  });

export type GenerationInput = z.infer<typeof GenerationInputSchema>;

/**
 * The server picks the murderer, never the model, so the choice is random and
 * checkable. Anyone but the detective can be picked; nobody can opt out.
 */
export function pickMurderer(
  guests: string[],
  detective: string,
  rand: (max: number) => number = randomInt,
): string {
  const pool = guests.filter((g) => g !== detective);
  if (pool.length === 0) throw new Error("No guest can be the murderer");
  return pool[rand(pool.length)]!;
}

/** Guests who hold one clue per room: everyone except the detective and the murderer. */
export function ordinaryGuests(input: Pick<GenerationInput, "guests" | "detective" | "murderer">): string[] {
  return input.guests.filter((g) => g !== input.detective && g !== input.murderer);
}
