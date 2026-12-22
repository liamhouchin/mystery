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
  cards: { guest: string; surname: string; tagline: string; knows: string; wear: string; facts: string[] }[];
};

// Words that would point at the culprit or the crime, per case. Cards go out days ahead.
const SPOILERS: Record<string, RegExp[]> = {
  "empty-vintage": [/wax/i, /weight/i, /balance/i, /ruby/i, /refill/i, /metropole/i, /cuff/i, /jacket/i,
    /boot room/i, /back passage/i, /cellar book/i, /\bkey/i, /\bcount(s|ed|ing)?\b/i, /inventory/i, /library/i],
  "will-at-midnight": [/honey/i, /foxglove/i, /heart drops/i, /\bdrops\b/i, /toddy/i, /crossword/i, /\bforg(e|ed|ery|ing)\b/i,
    /loan/i, /\bbank/i, /nessie/i, /thumbprint/i, /screens passage/i, /stone/i, /police/i],
  "midnight-seance": [/emerald/i, /\bring\b/i, /pawn/i, /vienna/i, /trieste/i, /envelope/i, /crystal/i,
    /button/i, /\bjet\b/i, /cuff/i, /sleeve/i, /incense/i, /countess/i, /zichy/i, /stove/i, /black/i, /dark/i],
};
// Nothing on a card may talk about the crime or a hidden role.
const NEVER_ON_A_CARD = [/murder/i, /\bkill/i, /\bsecrets?\b/i, /guilt/i, /motive/i, /alibi/i, /weapon/i, /poison/i,
  /culprit/i, /suspect/i, /\bclue/i, /\{\{p\d\}\}/];
const CARD_LIMITS = { tagline: [40, 120], knows: [60, 130], wear: [60, 130], fact: [40, 110] } as const;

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

  it("make the culprit's card no longer or shorter than the rest of the table's", () => {
    for (const { story } of files.filter(f => f.name.endsWith("-8.json"))) {
      const kinds = new Map(story.mystery.characters.map(c => [c.guest, c.kind]));
      const size = (c: StoryFile["cards"][number]) => [c.tagline, c.knows, c.wear, ...c.facts].join("").length;
      const others = story.cards.filter(c => kinds.get(c.guest) === "guest").map(size);
      const culprit = size(story.cards.find(c => kinds.get(c.guest) === "murderer")!);
      expect(culprit, story.id).toBeGreaterThan(Math.min(...others));
      expect(culprit, story.id).toBeLessThan(Math.max(...others));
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

    it("gives every character a spoiler-free card of the same shape", () => {
      expect(story.cards.map(c => c.guest)).toEqual(m.characters.map(c => c.guest));
      const culprit = murderer[0]!;
      for (const card of story.cards) {
        const character = m.characters.find(c => c.guest === card.guest)!;
        expect(Object.keys(card).sort()).toEqual(["facts", "guest", "knows", "surname", "tagline", "wear"]);
        expect(card.surname).toBe(character.surname);
        expect(card.facts).toHaveLength(2);
        const fields: [string, string, readonly [number, number]][] = [
          ["tagline", card.tagline, CARD_LIMITS.tagline], ["knows", card.knows, CARD_LIMITS.knows],
          ["wear", card.wear, CARD_LIMITS.wear], ...card.facts.map(f => ["fact", f, CARD_LIMITS.fact] as [string, string, readonly [number, number]]),
        ];
        for (const [field, text, [min, max]] of fields) {
          expect([...text].length, `${card.surname} ${field}: ${text}`).toBeGreaterThanOrEqual(min);
          expect([...text].length, `${card.surname} ${field}: ${text}`).toBeLessThanOrEqual(max);
          for (const word of [...NEVER_ON_A_CARD, ...SPOILERS[story.id]!]) expect(text, `${card.surname} ${field}`).not.toMatch(word);
          // A card never quotes the culprit's own story.
          for (const source of [culprit.secret, culprit.murderer!.whatYouDid, m.solution.motive, m.solution.weapon]) {
            expect(source ?? "").not.toContain(text);
          }
          if (character.secret) expect(character.secret).not.toContain(text);
        }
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

describe("character handbook", () => {
  type Item = { q: string; a: string; stages: string[] };
  type Faq = { rules: Item[]; seats: { guest: string; items: Item[] }[] };
  const stories = files.map(f => ({ name: f.name, story: f.story, faq: (f.story as unknown as { faq: Faq }).faq }));

  it("gives every seat the same five questions in the same words and stages", () => {
    for (const { name, story, faq } of stories) {
      expect(faq.seats.map(s => s.guest), name).toEqual(story.mystery.characters.map(c => c.guest));
      const pattern = (items: Item[]) => items.map(i => `${i.q}|${i.stages.join()}`);
      for (const s of faq.seats) {
        expect(s.items, `${name} ${s.guest}`).toHaveLength(5);
        expect(pattern(s.items), `${name} ${s.guest}`).toEqual(pattern(faq.seats[0]!.items));
      }
    }
  });

  it("has six shared rules questions that name nobody", () => {
    for (const { name, faq } of stories) {
      expect(faq.rules, name).toHaveLength(6);
      for (const r of faq.rules) expect(r.a).not.toMatch(/\{\{p\d\}\}/);
    }
  });

  it("never lets an innocent's answers name the culprit or quote another player's secret or clue", () => {
    for (const { name, story, faq } of stories) {
      const culprit = story.mystery.characters.find(c => c.kind === "murderer")!;
      for (const c of story.mystery.characters.filter(c => c.kind !== "murderer")) {
        const text = faq.seats.find(s => s.guest === c.guest)!.items.map(i => i.a).join("\n");
        expect(text, `${name} ${c.guest}`).not.toContain(culprit.guest);
        expect(text, `${name} ${c.guest}`).not.toContain(culprit.surname);
        for (const other of story.mystery.characters.filter(o => o.guest !== c.guest)) {
          const private_ = [other.secret, other.murderer?.whatYouDid, other.murderer?.coverStory, ...other.clues.map(x => x.text)];
          for (const line of private_) if (line) expect(text, `${name} ${c.guest}`).not.toContain(line);
        }
      }
    }
  });

  it("scopes answers by stage and hides reveal-only answers until the reveal", async () => {
    const { faqFor } = await import("./stories");
    const at = (stage: "briefs" | "room" | "voting" | "reveal") => faqFor("will-at-midnight", 4, "{{p2}}", stage);
    expect(at("briefs").character).toHaveLength(4);
    expect(at("room").character).toHaveLength(5);
    expect(at("voting").character.map(i => i.q)).toEqual(
      ["Can I lie about my secret?", "What do I say if asked where I was tonight?", "What happens if someone accuses me?"]);
    expect(at("reveal").character).toHaveLength(0);
    const secretQ = "Can I tell everyone my secret now?";
    for (const stage of ["briefs", "room", "voting"] as const) expect(at(stage).rules.map(r => r.q)).not.toContain(secretQ);
    expect(at("reveal").rules.map(r => r.q)).toEqual([secretQ]);
    expect(Object.keys(at("room").character[0]!).sort()).toEqual(["a", "q"]);
  });
});
