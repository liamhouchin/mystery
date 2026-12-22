import { publicEvidenceCount } from "./evidence";
import { ordinaryGuests, type GenerationInput } from "./input";
import { manorRooms } from "./settings";
import type { Mystery } from "./schema";

/** A small valid input and a mechanically built mystery that passes every check. For tests only. */
export function sampleInput(guestCount = 4, roomCount = 4): GenerationInput {
  const guests = ["Laura", "Tim", "Erin", "Liam", "Emily", "Mike", "Sam", "Priya"].slice(0, guestCount);
  return {
    victim: { name: "Alistair Crane", tie: "A wine merchant who hosted us every winter" },
    mood: "dry_serious",
    setting: { name: "Country manor", description: "An English country house in the 1920s." },
    rooms: manorRooms(roomCount),
    minutesPerRoom: 10,
    guests,
    detective: "Erin",
    murderer: "Tim",
  };
}

const DETAILS = [
  "A candle guttered out", "Somebody dropped a glove", "Rain hammered the window", "A clock struck nine",
  "Mrs. Pell carried a tray", "The dog barked twice", "A cigar burned unattended", "Footsteps crossed the ceiling",
  "Somebody whistled a tune", "Glass broke somewhere below", "A letter lay unopened", "The lamp flickered blue",
  "Coins spilled across the floor", "A door slammed upstairs", "Someone laughed too loudly", "Wet boots stood drying",
  "The piano lid banged shut", "A book fell open", "Perfume hung heavy", "Ashes stirred cold",
  "A curtain moved oddly", "Ice cracked in glasses", "Mud streaked the tiles", "Smoke curled from nowhere",
];

export function validMystery(input: GenerationInput): Mystery {
  const ordinary = ordinaryGuests(input);
  const timeline: Mystery["timeline"] = [];
  let id = 1;
  const entry = (roomId: string, present: string[]) => {
    timeline.push({ id, time: `9:${String(id).padStart(2, "0")}`, roomId, event: `Event ${id}`, present });
    return id++;
  };
  const publicRef = entry(input.rooms[0]!.id, [input.murderer, "Mrs. Pell"]);

  const clues = new Map(
    ordinary.map((g) => [
      g,
      input.rooms.map((r, i) => ({
        roomId: r.id,
        text: `${DETAILS[(ordinary.indexOf(g) * 3 + i) % DETAILS.length]} in the ${r.name.toLowerCase()}.`,
        timelineRef: entry(r.id, [g, input.murderer]),
        implicatesMurderer: i === input.rooms.length - 1,
        physical: i === 2,
      })),
    ]),
  );

  const surnames = ["Vane", "Ashby", "Holt", "Thorne", "Marsh", "Calloway", "Reed", "Shah"];
  return {
    title: "Death at the Manor",
    npcs: [{ name: "Mrs. Pell", role: "Housekeeper" }],
    timeline,
    solution: {
      murderer: input.murderer,
      motive: "A debt",
      method: "A blow",
      weapon: "A decanter",
      time: timeline[timeline.length - 1]!.time,
      roomId: input.rooms[input.rooms.length - 1]!.id,
      readAloud: "It was Tim.",
      howItFits: input.rooms.slice(0, 3).map((room, i) => ({
        text: "A clue explains the crime.", roomId: room.id, guest: ordinary[i % ordinary.length]!, exhibit: 0,
      })),
    },
    characters: input.guests.map((g, i) => {
      const kind = g === input.murderer ? "murderer" : g === input.detective ? "detective" : "guest";
      return {
        guest: g,
        surname: surnames[i]!,
        kind,
        roleLine: "An old friend.",
        personality: "Talks too fast when nervous.",
        secret: kind === "detective" ? null : "A secret.",
        evening: kind === "guest" ? "You played cards, then fetched your coat." : "",
        talkAbout: kind === "detective" ? [] : ["The victim owed you money.", "You hate the cellar."],
        ask: kind === "detective" ? { guest: "", question: "" } : { guest: g === input.detective ? input.guests.find((x) => x !== g)! : input.detective, question: "Where were you at nine?" },
        clues: kind === "guest" ? clues.get(g)! : [],
        murderer:
          kind === "murderer"
            ? {
                whatYouDid: "You did it.",
                coverStory: "You were looking for a corkscrew.",
                tips: input.rooms.map((r) => ({ roomId: r.id, text: "Stay calm." })),
              }
            : null,
      };
    }),
    detective: {
      rooms: input.rooms.map((r, i) => ({
        roomId: r.id,
        readAloud: "The room is quiet.",
        questions: ["Who was here?", "What is missing?"],
        publicEvidence: Array.from({ length: publicEvidenceCount(input.guests.length, i) }, () => ({
          text: "Mrs. Pell says the door was bolted.",
          timelineRef: publicRef,
          implicatesMurderer: i === input.rooms.length - 1,
        })),
      })),
    },
    redHerrings: ["Laura's dented car"],
  };
}
