import type { Room } from "./input";

/**
 * The six ready-made places a mystery can happen. Each has five rooms in
 * visiting order, with how they connect, and a short shape for 3 or 4 rooms
 * that keeps the route of a crime possible.
 */

type Preset = {
  id: string;
  name: string;
  tag: string; // shown under the name on the setup screen
  description: string; // given to the model
  rooms: Room[];
  orders: Record<3 | 4 | 5, string[]>;
};

const r = (id: string, name: string, feature: string, connections: [string, string][]): Room => ({
  id,
  name,
  feature,
  connections: connections.map(([to, via]) => ({ to, via })),
});

export const PRESETS: Preset[] = [
  {
    id: "manor",
    name: "Country manor",
    tag: "1920s",
    description: "An English country house in the 1920s, on a wet autumn night. Servants, decanters and old family money.",
    rooms: [
      r("drawing-room", "Drawing room", "A sideboard of decanters, a card table, and a fire that has been let go out.", [["library", "the front hall"], ["kitchen", "the back passage"], ["conservatory", "the glass doors"]]),
      r("library", "Library", "A writing desk, shelves of account ledgers, and a window seat behind heavy curtains.", [["drawing-room", "the front hall"]]),
      r("conservatory", "Conservatory", "Palms in pots, a tiled floor that shows muddy footprints, and a door to the lawn.", [["drawing-room", "the glass doors"]]),
      r("kitchen", "Kitchen", "A garden door, a long scrubbed table, and the head of the servants' stair where the cellar key hangs.", [["drawing-room", "the back passage"], ["cellar", "the servants' stair"]]),
      r("cellar", "Cellar", "Wine racks, one bare bulb, and no way out but the stair.", [["kitchen", "the servants' stair"]]),
    ],
    orders: { 3: ["drawing-room", "library", "kitchen"], 4: ["drawing-room", "library", "kitchen", "cellar"], 5: ["drawing-room", "library", "conservatory", "kitchen", "cellar"] },
  },
  {
    id: "penthouse",
    name: "New York penthouse",
    tag: "New Year's Eve, 1929",
    description: "An Art Deco penthouse forty floors above Manhattan on New Year's Eve 1929, two months after the stock market crash. Champagne, ruined fortunes, and a private elevator that has stopped between floors.",
    rooms: [
      r("salon", "Living room", "A black piano, a tower of champagne glasses, and tall windows over Central Park.", [["terrace", "the glass doors"], ["study", "the pocket doors"], ["elevator-hall", "the front foyer"]]),
      r("terrace", "Roof terrace", "Snow on the parapet, clipped trees in tubs, and the street forty floors down.", [["salon", "the glass doors"]]),
      r("study", "Study", "A stock ticker, a wall safe, and burned paper in the grate.", [["salon", "the pocket doors"]]),
      r("elevator-hall", "Elevator hall", "A stopped elevator, a coat closet, and the telephone down to the doorman.", [["salon", "the front foyer"], ["kitchen", "the service passage"]]),
      r("kitchen", "Kitchen", "Silver trays, an ice pick, and a locked door to the service stair.", [["elevator-hall", "the service passage"]]),
    ],
    orders: { 3: ["salon", "study", "elevator-hall"], 4: ["salon", "study", "elevator-hall", "kitchen"], 5: ["salon", "terrace", "study", "elevator-hall", "kitchen"] },
  },
  {
    id: "ocean-liner",
    name: "Ocean liner",
    tag: "Mid-Atlantic",
    description: "A luxury ocean liner in 1934, four days out from Southampton, mid-Atlantic. Dinner jackets, a jazz band, and nowhere to go.",
    rooms: [
      r("ballroom", "Ballroom", "A sprung dance floor, a bandstand, and doors to the promenade.", [["promenade", "the starboard doors"], ["smoking-room", "the grand stair"], ["purser", "the main corridor"]]),
      r("smoking-room", "Smoking room", "Leather chairs, card tables, and a steward who sees everything.", [["ballroom", "the grand stair"]]),
      r("purser", "Purser's office", "The ship's safe, the passenger list, and a ledger of valuables.", [["ballroom", "the main corridor"], ["cabin", "the first-class corridor"]]),
      r("cabin", "Stateroom", "The victim's cabin: a porthole, a steamer trunk, and an unmade bed.", [["purser", "the first-class corridor"]]),
      r("promenade", "Promenade deck", "Wind, spray, deckchairs, and a long drop to the sea.", [["ballroom", "the starboard doors"]]),
    ],
    orders: { 3: ["ballroom", "purser", "cabin"], 4: ["ballroom", "smoking-room", "purser", "cabin"], 5: ["ballroom", "smoking-room", "promenade", "purser", "cabin"] },
  },
  {
    id: "castle",
    name: "Highland castle",
    tag: "Storm outside",
    description: "A crumbling Scottish castle on a loch, during a winter storm. A family gathering for the reading of a will.",
    rooms: [
      r("great-hall", "Great hall", "A long table, stag heads, and a fire big enough to stand in.", [["chapel", "the cloister"], ["kitchens", "the screens passage"], ["tower", "the turnpike stair"]]),
      r("chapel", "Chapel", "Cold pews, a family crypt below, and candles that should not be lit.", [["great-hall", "the cloister"]]),
      r("kitchens", "Kitchens", "Copper pans, a meat cleaver rack, and a door to the courtyard.", [["great-hall", "the screens passage"], ["dungeon", "the cellar steps"]]),
      r("tower", "Tower study", "The laird's papers, a telescope, and a window over the loch.", [["great-hall", "the turnpike stair"]]),
      r("dungeon", "Dungeon", "Old stone, iron rings in the wall, and the castle's wine.", [["kitchens", "the cellar steps"]]),
    ],
    orders: { 3: ["great-hall", "tower", "kitchens"], 4: ["great-hall", "tower", "kitchens", "dungeon"], 5: ["great-hall", "chapel", "tower", "kitchens", "dungeon"] },
  },
  {
    id: "hollywood",
    name: "Hollywood mansion",
    tag: "1950s",
    description: "A film star's mansion in the Hollywood hills in 1955, the night of a premiere party. Cocktails, gossip columnists and contracts.",
    rooms: [
      r("living-room", "Living room", "A white piano, a cocktail cart, and a wall of signed photographs.", [["pool", "the terrace doors"], ["den", "the hallway"], ["dressing-room", "the curved stair"]]),
      r("pool", "Pool terrace", "Lanterns on the water, a cabana, and a gate to the canyon road.", [["living-room", "the terrace doors"]]),
      r("den", "Screening room", "Twelve velvet seats, a projector, and reels of unreleased film.", [["living-room", "the hallway"], ["garage", "the service door"]]),
      r("dressing-room", "Dressing room", "Mirrors ringed with bulbs, furs, and a locked jewellery box.", [["living-room", "the curved stair"]]),
      r("garage", "Garage", "Two convertibles, oil on the floor, and the chauffeur's flat above.", [["den", "the service door"]]),
    ],
    orders: { 3: ["living-room", "dressing-room", "den"], 4: ["living-room", "pool", "dressing-room", "den"], 5: ["living-room", "pool", "dressing-room", "den", "garage"] },
  },
  {
    id: "night-train",
    name: "Night train",
    tag: "Across Europe",
    description: "A sleeper train crossing Europe in 1936, stopped by snow in the Alps. Diplomats, smugglers and a missing conductor's key.",
    rooms: [
      r("dining-car", "Dining car", "White tablecloths, rattling glasses, and the menu for a dinner nobody finished.", [["lounge", "the forward vestibule"], ["sleeper", "the rear vestibule"]]),
      r("lounge", "Lounge car", "Armchairs, a bar, and a window that will not quite shut.", [["dining-car", "the forward vestibule"], ["baggage", "the platform between cars"]]),
      r("sleeper", "Sleeping car", "A narrow corridor of compartments, one with its blind drawn.", [["dining-car", "the rear vestibule"], ["compartment", "the corridor"]]),
      r("compartment", "Compartment 7", "The victim's compartment: two bunks, a locked case, and a cold cup of tea.", [["sleeper", "the corridor"]]),
      r("baggage", "Baggage car", "Trunks, mail sacks, and a sliding door onto the snow.", [["lounge", "the platform between cars"]]),
    ],
    orders: { 3: ["dining-car", "sleeper", "compartment"], 4: ["dining-car", "lounge", "sleeper", "compartment"], 5: ["dining-car", "lounge", "baggage", "sleeper", "compartment"] },
  },
];

export const presetById = (id: string) => PRESETS.find((p) => p.id === id);

/** Rooms of a preset, in visiting order, with connections to absent rooms removed. */
export function presetRooms(id: string, count: number): Room[] {
  const p = presetById(id);
  const ids = p?.orders[count as 3 | 4 | 5];
  if (!p || !ids) throw new Error(`No layout for ${id} with ${count} rooms`);
  return ids.map((rid) => {
    const room = p.rooms.find((x) => x.id === rid)!;
    return { ...room, connections: room.connections.filter((c) => ids.includes(c.to)) };
  });
}

/** Kept for older callers: the country manor. */
export const manorRooms = (count: number) => presetRooms("manor", count);
