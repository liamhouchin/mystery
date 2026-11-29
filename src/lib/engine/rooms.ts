import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { modelName } from "./generate";
import { RoomSchema, type Room } from "./input";

/**
 * Rooms for a setting the host described in their own words ("a frat house",
 * "the office party"). One short call, no thinking, a few seconds.
 */

const RoomsOut = z.object({
  rooms: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      feature: z.string(),
      connections: z.array(z.object({ to: z.string(), via: z.string() })),
    }),
  ),
});

const PROMPT = (description: string, count: number) => `A group of friends will play a murder mystery set here: "${description}"

Invent the ${count} rooms or areas of this place the evening moves through, in the order the guests will visit them. Pick places where a story can happen: somewhere social, somewhere private, somewhere with a second way in or out, and somewhere the body is found.

For each room:
- id: lower case letters and dashes, unique, such as "back-porch".
- name: two or three words, such as "Back porch".
- feature: one sentence, at most 20 words, of concrete things in it that could matter: doors, objects, hiding places.
- connections: how it leads to the other rooms in this list, each with a short "via", such as "the side door" or "the back stair". Every room connects to at least one other, and you can get from any room to any other.

If the description is not a real place or asks for anything unsuitable, use an ordinary large house.`;

const FALLBACK: Room[] = [
  { id: "main-room", name: "Main room", feature: "Sofas, a drinks table, and a door to the hall.", connections: [{ to: "kitchen", via: "the hall" }, { to: "study", via: "the corridor" }, { to: "garden", via: "the back door" }] },
  { id: "kitchen", name: "Kitchen", feature: "A knife block, a back door, and stairs down to the basement.", connections: [{ to: "main-room", via: "the hall" }, { to: "basement", via: "the basement stairs" }] },
  { id: "study", name: "Study", feature: "A locked desk, papers, and a window onto the side path.", connections: [{ to: "main-room", via: "the corridor" }] },
  { id: "garden", name: "Garden", feature: "A dark lawn, a shed, and a gate to the road.", connections: [{ to: "main-room", via: "the back door" }] },
  { id: "basement", name: "Basement", feature: "Boxes, a single bulb, and no other way out.", connections: [{ to: "kitchen", via: "the basement stairs" }] },
];

export function fallbackRooms(count: number): Room[] {
  const ids = { 3: ["main-room", "study", "kitchen"], 4: ["main-room", "study", "kitchen", "basement"], 5: ["main-room", "garden", "study", "kitchen", "basement"] }[count as 3 | 4 | 5] ?? [];
  return ids.map((id) => {
    const r = FALLBACK.find((x) => x.id === id)!;
    return { ...r, connections: r.connections.filter((c) => ids.includes(c.to)) };
  });
}

/** Checks a room list: right count, unique ids, connections that exist, all rooms reachable. */
export function roomsProblem(rooms: Room[], count: number): string | null {
  if (rooms.length !== count) return `expected ${count} rooms, got ${rooms.length}`;
  if (!rooms.every((r) => RoomSchema.safeParse(r).success)) return "a room has a bad id or name";
  const ids = rooms.map((r) => r.id);
  if (new Set(ids).size !== ids.length) return "room ids repeat";
  if (rooms.some((r) => r.connections.some((c) => !ids.includes(c.to) || c.to === r.id))) return "a connection points nowhere";
  const links = new Map(ids.map((id) => [id, new Set<string>()]));
  rooms.forEach((r) => r.connections.forEach((c) => { links.get(r.id)!.add(c.to); links.get(c.to)!.add(r.id); }));
  const seen = new Set([ids[0]!]);
  const queue = [ids[0]!];
  while (queue.length) for (const n of links.get(queue.shift()!)!) if (!seen.has(n)) { seen.add(n); queue.push(n); }
  return seen.size === ids.length ? null : "some rooms cannot be reached";
}

export async function roomsForSetting(
  description: string,
  count: number,
  opts: { client?: Anthropic; model?: string } = {},
): Promise<{ rooms: Room[]; usedFallback: boolean }> {
  const client = opts.client ?? new Anthropic({ maxRetries: 2 });
  try {
    const res = await client.messages.create({
      model: opts.model ?? modelName(),
      max_tokens: 2000,
      // This model's setting for answering without thinking first.
      thinking: { type: "between_tools" } as unknown as Anthropic.ThinkingConfigParam,
      output_config: { format: { type: "json_schema", schema: zodOutputFormat(RoomsOut).schema } },
      messages: [{ role: "user", content: PROMPT(description, count) }],
    });
    const text = res.content.filter((b): b is Anthropic.TextBlock => b.type === "text").map((b) => b.text).join("");
    const parsed = RoomsOut.safeParse(JSON.parse(text));
    if (parsed.success) {
      const rooms = parsed.data.rooms.map((r) => ({ ...r, id: r.id.toLowerCase().replace(/[^a-z0-9-]+/g, "-").slice(0, 40) }));
      if (!roomsProblem(rooms, count)) return { rooms, usedFallback: false };
    }
  } catch {
    /* fall through to the plain house */
  }
  return { rooms: fallbackRooms(count), usedFallback: true };
}
