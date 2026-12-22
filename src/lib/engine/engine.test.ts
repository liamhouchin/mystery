import { describe, expect, it } from "vitest";
import { publicEvidenceCount } from "./evidence";
import { sampleInput, validMystery } from "./fixture";
import { DIFFICULTIES, GenerationInputSchema, pickMurderer } from "./input";
import { manorRooms, presetRooms, PRESETS } from "./settings";
import { repairMystery } from "./repair";
import { fallbackRooms, roomsProblem } from "./rooms";
import { buildUserPrompt } from "./prompt";
import type { Mystery } from "./schema";
import { validateMystery } from "./validate";

const clone = <T>(x: T): T => structuredClone(x);
const guest = (m: Mystery, name: string) => m.characters.find((c) => c.guest === name)!;

function failuresAfter(change: (m: Mystery) => void, guests = 6, rooms = 4) {
  const input = sampleInput(guests, rooms);
  const m = clone(validMystery(input));
  change(m);
  return validateMystery(m, input);
}

describe("fixture", () => {
  it.each([4, 5, 6, 7, 8])("passes every check with %i guests", (n) => {
    for (const rooms of [3, 4, 5]) {
      const input = sampleInput(n, rooms);
      expect(validateMystery(validMystery(input), input)).toEqual([]);
    }
  });
});

describe("publicEvidenceCount", () => {
  it("keeps at least four pieces of evidence in every room", () => {
    for (let g = 4; g <= 8; g++) {
      for (let r = 0; r < 5; r++) {
        expect(g - 2 + publicEvidenceCount(g, r)).toBeGreaterThanOrEqual(4);
        if (r > 0) expect(publicEvidenceCount(g, r)).toBeGreaterThanOrEqual(1);
      }
    }
  });
  it("matches the spec table", () => {
    expect([0, 1].map((r) => publicEvidenceCount(4, r))).toEqual([2, 2]);
    expect([0, 1].map((r) => publicEvidenceCount(5, r))).toEqual([1, 1]);
    expect([0, 1].map((r) => publicEvidenceCount(6, r))).toEqual([0, 1]);
    expect([0, 1].map((r) => publicEvidenceCount(8, r))).toEqual([0, 1]);
  });
});

describe("pickMurderer", () => {
  it("never picks the detective and can pick anyone else", () => {
    const guests = ["A", "B", "C", "D"];
    const picks = new Set([0, 1, 2].map((i) => pickMurderer(guests, "B", () => i)));
    expect(picks).toEqual(new Set(["A", "C", "D"]));
    for (let i = 0; i < 200; i++) expect(pickMurderer(guests, "B")).not.toBe("B");
  });
});

describe("input", () => {
  it("accepts the sample", () => {
    expect(GenerationInputSchema.safeParse(sampleInput()).success).toBe(true);
  });
  it.each([
    ["three guests", (i: ReturnType<typeof sampleInput>) => { i.guests = i.guests.slice(0, 3); }],
    ["duplicate names", (i: ReturnType<typeof sampleInput>) => { i.guests[1] = "laura"; }],
    ["detective as murderer", (i: ReturnType<typeof sampleInput>) => { i.murderer = i.detective; }],
    ["detective not a guest", (i: ReturnType<typeof sampleInput>) => { i.detective = "Zed"; }],
    ["victim shares a guest's name", (i: ReturnType<typeof sampleInput>) => { i.victim.name = "Laura Smith"; }],
    ["unknown connection", (i: ReturnType<typeof sampleInput>) => { i.rooms[0]!.connections.push({ to: "attic", via: "a ladder" }); }],
  ])("rejects %s", (_, change) => {
    const i = sampleInput();
    change(i);
    expect(GenerationInputSchema.safeParse(i).success).toBe(false);
  });
});

describe("manorRooms", () => {
  it.each([3, 4, 5])("gives %i rooms whose connections all exist", (n) => {
    const rooms = manorRooms(n);
    const ids = rooms.map((r) => r.id);
    expect(rooms).toHaveLength(n);
    rooms.forEach((r) => r.connections.forEach((c) => expect(ids).toContain(c.to)));
  });
});

describe("validateMystery", () => {
  it("1: every guest exactly once, names exact", () => {
    expect(failuresAfter((m) => { guest(m, "Laura").guest = "Lara"; }).join()).toMatch(/Laura/);
    expect(failuresAfter((m) => { m.characters.push(clone(guest(m, "Liam"))); }).join()).toMatch(/exactly once/);
    expect(failuresAfter((m) => { guest(m, "Liam").surname = guest(m, "Laura").surname; }).join()).toMatch(/different surname/);
  });

  it("2: one murderer and one detective, matching the input", () => {
    expect(failuresAfter((m) => { m.solution.murderer = "Laura"; }).join()).toMatch(/solution.murderer/);
    expect(failuresAfter((m) => { m.solution.murderer = "Tim Ashby"; })).toEqual([]);
    expect(failuresAfter((m) => { guest(m, "Erin").kind = "guest"; }).join()).toMatch(/detective/);
    expect(failuresAfter((m) => { guest(m, "Erin").secret = "x"; }).join()).toMatch(/secret: null/);
    expect(failuresAfter((m) => { guest(m, "Tim").murderer = null; }).join()).toMatch(/murderer object/);
  });

  it("3: one clue, tip and detective room per room, in order", () => {
    expect(failuresAfter((m) => { guest(m, "Laura").clues.pop(); }).join()).toMatch(/Laura's clues/);
    expect(failuresAfter((m) => { guest(m, "Laura").clues.reverse(); }).join()).toMatch(/in this order/);
    expect(failuresAfter((m) => { guest(m, "Tim").murderer!.tips.pop(); }).join()).toMatch(/tips/);
    expect(failuresAfter((m) => { m.detective.rooms.pop(); }).join()).toMatch(/detective.rooms/);
    expect(failuresAfter((m) => { m.detective.rooms[1]!.publicEvidence = []; }).join()).toMatch(/exactly 1 publicEvidence/);
    expect(failuresAfter((m) => { m.detective.rooms[0]!.questions = ["One?"]; }).join()).toMatch(/2 or 3 questions/);
  });

  it("4: clues point to timeline entries the guest witnessed", () => {
    expect(failuresAfter((m) => { guest(m, "Laura").clues[0]!.timelineRef = 999; }).join()).toMatch(/does not exist/);
    expect(failuresAfter((m) => { guest(m, "Laura").clues[0]!.timelineRef = guest(m, "Liam").clues[0]!.timelineRef; }).join())
      .toMatch(/Laura is not in its present list/);
    expect(failuresAfter((m) => { m.timeline[1]!.present = ["Laura Vane", "Tim"]; m.timeline[1]!.id = guest(m, "Laura").clues[0]!.timelineRef; })).toEqual([]);
  });

  it("5: evidence against the murderer is spread across guests", () => {
    const keepOne = (m: Mystery) =>
      m.characters.forEach((c) => c.clues.forEach((x) => { x.implicatesMurderer = c.guest === "Laura" && x === c.clues[0]; }));
    expect(failuresAfter(keepOne).join()).toMatch(/At least 2 different guests/);
    expect(failuresAfter((m) => m.detective.rooms.forEach((r) => r.publicEvidence.forEach((p) => { p.implicatesMurderer = false; })), 4).join())
      .toMatch(/With 4 guests/);
  });

  it("5b: early rooms point at the culprit sparingly", () => {
    expect(failuresAfter((m) => { guest(m, "Liam").clues[0]!.implicatesMurderer = true; guest(m, "Laura").clues[0]!.implicatesMurderer = true; }).join()).toMatch(/room 1 \(drawing-room\) 2 pieces/);
    expect(failuresAfter((m) => { guest(m, "Liam").clues[1]!.implicatesMurderer = true; guest(m, "Laura").clues[1]!.implicatesMurderer = true; })).toEqual([]);
    expect(failuresAfter((m) => { ["Liam", "Laura", "Emily"].forEach((n) => { guest(m, n).clues[1]!.implicatesMurderer = true; }); }).join()).toMatch(/room 2 \(library\) /);
  });

  it("5c: two guests never remember a room in nearly the same words", () => {
    expect(failuresAfter((m) => { guest(m, "Liam").clues[0]!.text = "At nine you saw Tim by the stair with the key."; guest(m, "Laura").clues[0]!.text = "At nine you saw Tim by the stair with a key."; }).join())
      .toMatch(/nearly the same thing/);
    expect(failuresAfter((m) => { guest(m, "Liam").clues[0]!.text = "At nine you saw Tim by the stair."; guest(m, "Laura").clues[0]!.text = "You heard the decanter smash in the hall."; })).toEqual([]);
  });

  it("6: at least one physical clue", () => {
    expect(failuresAfter((m) => m.characters.forEach((c) => c.clues.forEach((x) => { x.physical = false; }))).join()).toMatch(/physical/);
  });

  it("7: word limits", () => {
    const long = (n: number) => Array.from({ length: n }, () => "word").join(" ");
    // A quarter of slack: 50 words passes a 40-word limit, 51 fails.
    expect(failuresAfter((m) => { guest(m, "Laura").clues[0]!.text = long(51); }).join()).toMatch(/51 words/);
    expect(failuresAfter((m) => { guest(m, "Laura").clues[0]!.text = long(50); })).toEqual([]);
    expect(failuresAfter((m) => { m.solution.readAloud = long(101); }).join()).toMatch(/solution.readAloud/);
  });

  it("character depth: talk points, a question for another guest, an evening", () => {
    expect(failuresAfter((m) => { guest(m, "Laura").talkAbout = ["Only one."]; }).join()).toMatch(/2 or 3 talkAbout/);
    expect(failuresAfter((m) => { guest(m, "Laura").ask = { guest: "Laura", question: "Why?" }; }).join()).toMatch(/another guest/);
    expect(failuresAfter((m) => { guest(m, "Laura").evening = ""; }).join()).toMatch(/needs an evening/);
    expect(failuresAfter((m) => { guest(m, "Tim").ask = { guest: "", question: "" }; }).join()).toMatch(/needs an ask/);
    expect(failuresAfter((m) => { guest(m, "Erin").talkAbout = ["x"]; }).join()).toMatch(/talkAbout \[\]/);
  });

  it("8: banned words", () => {
    expect(failuresAfter((m) => { guest(m, "Laura").clues[0]!.text = "You saw the killer."; }).join()).toMatch(/killer/);
    expect(failuresAfter((m) => { m.detective.rooms[0]!.readAloud = "One of you is a murderer."; }).join()).toMatch(/murderer/);
    expect(failuresAfter((m) => { m.detective.rooms[0]!.readAloud = "The night of the murder."; })).toEqual([]);
  });

  it("9: room ids exist", () => {
    expect(failuresAfter((m) => { m.solution.roomId = "attic"; }).join()).toMatch(/solution.roomId/);
    expect(failuresAfter((m) => { m.timeline[0]!.roomId = "attic"; }).join()).toMatch(/unknown roomId/);
    expect(failuresAfter((m) => { m.timeline[0]!.roomId = "elsewhere"; })).toEqual([]);
  });
});

describe("buildUserPrompt", () => {
  it("states the fixed roles and the exact evidence counts", () => {
    const p = buildUserPrompt(sampleInput(4, 4));
    expect(p).toContain("The one responsible: Tim");
    expect(p).toContain("Detective: Erin");
    expect(p).toContain("drawing-room 2, library 2, kitchen 2, cellar 2");
    expect(p).toContain("at least one publicEvidence piece must have implicatesMurderer: true");
    expect(buildUserPrompt(sampleInput(6, 3))).toContain("drawing-room 0, library 1, kitchen 1");
  });
});

describe("repairMystery", () => {
  it("keeps overlapping lobby names distinct through repair and timeline checks", () => {
    const input = sampleInput(4, 3);
    input.guests = ["Alex", "Tim", "Erin", "Alex J"];
    input.rooms = presetRooms("ocean-liner", 3);
    const m = validMystery(input);
    guest(m, "Alex").ask.guest = "alex j";
    const long = guest(m, "Alex J");
    long.guest = "ALEX J Thorne";
    const event = m.timeline.find(t => t.id === long.clues[0]!.timelineRef)!;
    const present = [...event.present];
    repairMystery(m, input);
    expect(m.characters.map(c => c.guest)).toEqual(input.guests);
    expect(guest(m, "Alex").ask.guest).toBe("Alex J");
    expect(event.present).toEqual(present);
    expect(validateMystery(m, input)).toEqual([]);
  });

  it("does not mistake the longer player name for the shorter witness or culprit", () => {
    const input = sampleInput();
    input.guests = ["Alex J", "Alex", "Erin", "Liam"];
    input.murderer = "Alex J";
    const m = validMystery(input);
    m.solution.murderer = "Alex J Vane";
    expect(validateMystery(repairMystery(m, input), input)).toEqual([]);
    const ref = guest(m, "Alex").clues[0]!.timelineRef;
    const event = m.timeline.find(t => t.id === ref)!;
    event.present = ["Alex J"];
    expect(validateMystery(m, input).join()).toContain("not in its present list");
    expect(validateMystery(repairMystery(m, input), input)).toEqual([]);
    input.murderer = "Alex";
    const wrong = validMystery(input);
    wrong.solution.murderer = "Alex J";
    expect(validateMystery(wrong, input).join()).toContain("solution.murderer");
  });

  it("fixes small faults without a second call", () => {
    const input = sampleInput(6, 4);
    const m = clone(validMystery(input));
    const ref = guest(m, "Laura").clues[0]!.timelineRef;
    m.timeline.find((t) => t.id === ref)!.present = ["Tim"]; // Laura left off
    m.detective.rooms[0]!.questions.push("Three?", "Four?");
    m.detective.rooms[1]!.publicEvidence.push({ ...m.detective.rooms[1]!.publicEvidence[0]! });
    guest(m, "Laura").clues[1]!.text = "You saw the killer leave.";
    guest(m, "Liam").guest = "liam";
    guest(m, "Erin").talkAbout = ["Something"];
    expect(validateMystery(repairMystery(m, input), input)).toEqual([]);
    expect(guest(m, "Laura").clues[1]!.text).toBe("You saw the one responsible leave.");
  });
});

describe("settings", () => {
  it.each(PRESETS.map((p) => p.id))("%s gives 3, 4 and 5 rooms that all connect", (id) => {
    for (const n of [3, 4, 5]) expect(roomsProblem(presetRooms(id, n), n)).toBeNull();
  });
  it("has a plain fallback house for described settings", () => {
    for (const n of [3, 4, 5]) expect(roomsProblem(fallbackRooms(n), n)).toBeNull();
  });
});

describe("party story checks", () => {
  it("rejects impossible simultaneous sightings", () => {
    expect(failuresAfter(m => { m.timeline[2]!.time = m.timeline[1]!.time; }).join()).toMatch(/two rooms/);
  });
  it("rejects a clock time that disagrees with the witnessed event", () => {
    expect(failuresAfter(m => { guest(m, "Laura").clues[0]!.text = "I saw Tim at 11:58."; }).join()).toMatch(/time.*timeline/i);
  });
  it("requires an actual exhibit or delivered clue per explanation", () => {
    expect(failuresAfter(m => { Object.assign(m.solution.howItFits[0]!, { roomId: "missing" }); }).join()).toMatch(/howItFits/);
  });
});

it("distinguishes a verified absence from the time a guest actually witnessed an event", () => {
  const check = (text: string) => failuresAfter(m => { guest(m, "Laura").clues[0]!.text = text; }).join();
  expect(check("At 9:01 you were not present, but at 9:02 you heard the bell.")).toBe("");
  expect(check("At 9:01 you heard the gong and at 9:02 you heard the bell.")).toMatch(/disagrees/);
  expect(check("At 8:04 you were not present, but at 9:02 you heard the bell.")).toMatch(/disagrees/);
  expect(check("At 9:02 you were not present.")).toMatch(/disagrees/);
});

describe("case difficulty", () => {
  it("makes the same trail more demanding as the host raises the level", () => {
    const input = sampleInput(6, 4);
    const m = validMystery(input);
    m.characters.filter(c => c.kind === "guest").slice(0, 2).forEach(c => { c.clues[0]!.implicatesMurderer = true; });
    expect(validateMystery(m, { ...input, difficulty: "rookie" })).toEqual([]);
    expect(validateMystery(m, { ...input, difficulty: "classic" }).join()).toMatch(/room 1/);
    m.characters.forEach(c => c.clues.forEach(x => { x.implicatesMurderer = false; }));
    for (const name of ["Laura", "Liam"]) guest(m, name).clues[3]!.implicatesMurderer = true;
    expect(validateMystery(m, { ...input, difficulty: "classic" })).toEqual([]);
    expect(validateMystery(m, { ...input, difficulty: "expert" }).join()).toMatch(/At least 3 different guests/);
  });

  it("requires evidence from multiple rooms in classic and expert and scales to four players", () => {
    const input = sampleInput(4, 3);
    const story = validMystery(input);
    expect(validateMystery(story, { ...input, difficulty: "expert" })).toEqual([]);
    story.solution.howItFits[2]!.roomId = story.solution.howItFits[0]!.roomId;
    expect(validateMystery(story, { ...input, difficulty: "expert" }).join()).toMatch(/3 different rooms/);
    expect(validateMystery(story, input)).toEqual([]);
    story.solution.howItFits[1]!.roomId = story.solution.howItFits[0]!.roomId;
    expect(validateMystery(story, input).join()).toMatch(/2 different rooms/);
  });
});

it.each(DIFFICULTIES)("supports %s cases across all maps, group sizes and room counts", difficulty => {
  for (const setting of PRESETS) {
    for (const n of [4, 5, 6, 7, 8]) {
      for (const count of [3, 4, 5]) {
        const input = { ...sampleInput(n, count), setting, rooms: presetRooms(setting.id, count), difficulty };
        expect(validateMystery(validMystery(input), input)).toEqual([]);
        expect(buildUserPrompt(input)).toContain({ rookie: "Rookie.", classic: "Classic.", expert: "Expert." }[difficulty]);
      }
    }
  }
});
