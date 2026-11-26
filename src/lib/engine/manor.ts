import type { Room } from "./input";

/** The imagined manor used when the host does not describe a real house. */
const ROOMS: Record<string, Room> = {
  "drawing-room": {
    id: "drawing-room",
    name: "Drawing room",
    feature: "A sideboard of decanters, a card table, and a fire that has been let go out.",
    connections: [
      { to: "library", via: "the front hall" },
      { to: "kitchen", via: "the back passage" },
      { to: "conservatory", via: "the glass doors" },
    ],
  },
  library: {
    id: "library",
    name: "Library",
    feature: "A writing desk, shelves of account ledgers, and a window seat behind heavy curtains.",
    connections: [{ to: "drawing-room", via: "the front hall" }],
  },
  conservatory: {
    id: "conservatory",
    name: "Conservatory",
    feature: "Palms in pots, a tiled floor that shows muddy footprints, and a door to the lawn.",
    connections: [{ to: "drawing-room", via: "the glass doors" }],
  },
  kitchen: {
    id: "kitchen",
    name: "Kitchen",
    feature: "A garden door, a long scrubbed table, and the head of the servants' stair where the cellar key hangs.",
    connections: [
      { to: "drawing-room", via: "the back passage" },
      { to: "cellar", via: "the servants' stair" },
    ],
  },
  cellar: {
    id: "cellar",
    name: "Cellar",
    feature: "Wine racks, one bare bulb, and no way out but the stair.",
    connections: [{ to: "kitchen", via: "the servants' stair" }],
  },
};

const ORDER: Record<number, string[]> = {
  3: ["drawing-room", "library", "kitchen"],
  4: ["drawing-room", "library", "kitchen", "cellar"],
  5: ["drawing-room", "library", "conservatory", "kitchen", "cellar"],
};

/** Rooms of the imagined manor, in visiting order, with connections to absent rooms removed. */
export function manorRooms(count: number): Room[] {
  const ids = ORDER[count];
  if (!ids) throw new Error(`The manor has layouts for 3 to 5 rooms, not ${count}`);
  return ids.map((id) => {
    const room = ROOMS[id]!;
    return { ...room, connections: room.connections.filter((c) => ids.includes(c.to)) };
  });
}
