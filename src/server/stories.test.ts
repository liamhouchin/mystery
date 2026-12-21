import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { presetById, presetRooms } from "@/lib/engine/settings";
import { MysterySchema, type Mystery } from "@/lib/engine/schema";
import { validateMystery } from "@/lib/engine/validate";
import { buildAll } from "../../scripts/stories/build.mjs";
import { castStory, catalog, storyById } from "./stories";
import type { GameConfig, Guest } from "./types";

type StoryFile = {
  id: string; title: string; teaser: string; settingId: string;
  mood: GameConfig["mood"]; difficulty: GameConfig["difficulty"];
  victim: { name: string; tie: string }; mystery: Mystery;
};

const dir = join(__dirname, "../content/stories");
const files = readdirSync(dir).filter(f => f.endsWith(".json")).map(name => ({
  name, story: JSON.parse(readFileSync(join(dir, name), "utf8")) as StoryFile,
}));

// Awkward lobby names: replacement patterns, apostrophes, accents, initials, spaces.
const NAMES = ["$&", "O’Neil", "D'Arcy", "Ana Lee", "J.J.", "émile", "$1 Bo", "jo"];
const TOKEN = /\{\{p(\d)\}\}/g;

const config = (s: StoryFile): GameConfig => {
  const p = presetById(s.settingId)!;
  return {
    storyId: s.id, victim: s.victim, mood: s.mood, difficulty: s.difficulty,
    setting: { id: p.id, name: p.name, description: p.description },
    rooms: presetRooms(p.id, 4), minutesPerRoom: 10,
  };
};
const guestsFor = (size: number, offset: number): Guest[] =>
  Array.from({ length: size }, (_, i) => ({
    id: `g${i}`, gameId: "game", name: NAMES[(i + offset) % NAMES.length]!,
    tokenHash: "", joinedAt: "", lastSeenAt: "",
  }));
const strings = (value: unknown): string[] =>
  typeof value === "string" ? [value] : Array.isArray(value) ? value.flatMap(strings)
    : value && typeof value === "object" ? Object.values(value).flatMap(strings) : [];

describe("ready-made story files", () => {
  it("are generated from their sources", async () => {
    for (const { file, json } of await buildAll()) {
      expect(readFileSync(file, "utf8"), `${file} is stale; run node scripts/stories/build.mjs`).toBe(json);
    }
  });

  it("cover every group size for every case, and every file is registered", () => {
    const ids = [...new Set(files.map(f => f.story.id))];
    expect(ids.length).toBeGreaterThanOrEqual(2);
    for (const id of ids) {
      for (const size of [4, 5, 6, 7, 8]) {
        const f = files.find(x => x.name === `${id}-${size}.json`);
        expect(f, `${id}-${size}.json`).toBeDefined();
        expect(storyById(id, size), `${id} at ${size} is registered in stories.ts`).toEqual(f!.story);
      }
    }
    expect(catalog().map(c => c.id).sort()).toEqual(ids.sort());
  });

  describe.each(files)("$name", ({ name, story }) => {
    const m = story.mystery;
    const size = Number(/-(\d)\.json$/.exec(name)![1]);
    const rooms = presetRooms(story.settingId, 4);
    const roomIds = rooms.map(r => r.id);
    const seats = Array.from({ length: size }, (_, i) => `{{p${i + 1}}}`);
    const murderer = m.characters.filter(c => c.kind === "murderer");
    const detective = m.characters.filter(c => c.kind === "detective");

    it("has the right cast for its size", () => {
      expect(MysterySchema.safeParse(m).success).toBe(true);
      expect(m.characters).toHaveLength(size);
      expect(m.characters.map(c => c.guest).sort()).toEqual([...seats].sort());
      expect(murderer).toHaveLength(1);
      expect(detective).toHaveLength(1);
      expect(m.solution.murderer).toBe(murderer[0]!.guest);
      expect(m.title).toBe(story.title);
    });

    it("uses four rooms of its setting, in order", () => {
      expect(rooms).toHaveLength(4);
      expect(m.detective.rooms.map(r => r.roomId)).toEqual(roomIds);
      expect(roomIds).toContain(m.solution.roomId);
      for (const t of m.timeline) expect([...roomIds, "elsewhere"]).toContain(t.roomId);
      for (const c of m.characters) {
        for (const list of [c.clues, c.murderer?.tips ?? []]) {
          if (list.length) expect(list.map(x => x.roomId)).toEqual(roomIds);
        }
      }
    });

    it("only uses seat tokens that exist", () => {
      for (const s of strings(story)) {
        for (const [token] of s.matchAll(TOKEN)) expect(seats, `${token} in "${s}"`).toContain(token);
      }
    });

    it("cites only evidence that players are given", () => {
      const ordinary = m.characters.filter(c => c.kind === "guest");
      for (const line of m.solution.howItFits) {
        const source = line.guest
          ? ordinary.find(c => c.guest === line.guest)?.clues.find(c => c.roomId === line.roomId)
          : m.detective.rooms.find(r => r.roomId === line.roomId)?.publicEvidence[line.exhibit - 1];
        expect(source, `${line.roomId} ${line.guest || line.exhibit}`).toBeDefined();
      }
      // The timeline holds the crime, with the one responsible there.
      expect(m.timeline.some(t => t.time === m.solution.time && t.roomId === m.solution.roomId &&
        t.present.includes(murderer[0]!.guest))).toBe(true);
    });

    it("keeps players’ text sensible", () => {
      const ids = new Set(m.timeline.map(t => t.id));
      expect(ids.size).toBe(m.timeline.length);
      for (const c of m.characters) {
        // Nobody remembers themselves in the third person, or asks the detective.
        for (const clue of c.clues) expect(clue.text).not.toContain(c.guest);
        if (c.kind !== "detective") {
          expect(c.ask.guest).not.toBe(detective[0]!.guest);
          expect(c.ask.guest).not.toBe(c.guest);
        }
      }
      // No spoilers before the game: the title and teaser never name the culprit.
      for (const s of [story.title, story.teaser]) {
        expect(s.toLowerCase()).not.toContain(murderer[0]!.surname.toLowerCase());
      }
    });

    it.each([0, 1, 2, 3, 4, 5, 6, 7])("casts and validates with awkward names (offset %i)", offset => {
      const guests = guestsFor(size, offset);
      const chosen = guests[offset % size]!;
      const cast = castStory(config(story), guests, chosen);
      expect(cast).not.toBeNull();
      const text = JSON.stringify(cast!.mystery);
      expect(text).not.toMatch(/\{\{p\d\}\}/);
      const names = guests.map(g => g.name);
      const responsible = guests.find(g => g.id === cast!.murdererGuestId)!;
      expect(responsible.id).not.toBe(chosen.id);
      expect(cast!.mystery.characters.find(c => c.kind === "detective")!.guest).toBe(chosen.name);
      expect(cast!.mystery.solution.murderer).toBe(responsible.name);
      expect(validateMystery(cast!.mystery, {
        ...config(story), guests: names, detective: chosen.name, murderer: responsible.name,
      })).toEqual([]);
    });
  });
});
