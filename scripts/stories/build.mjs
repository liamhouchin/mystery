// Builds the ready-made story files in src/content/stories from one source per case.
//
// A case is written once, for eight seats, with extra suspects layered in for bigger
// groups. This script cuts it down to each group size (4 to 8) and writes one JSON
// file per size in the shape src/server/stories.ts loads.
//
//   node scripts/stories/build.mjs          write the files
//   node scripts/stories/build.mjs --check  fail if a file is out of date
//
// Source conventions (see manor-empty-vintage.mjs):
// - Seats are "p1".."p8". In text, write {{p1}}; the loader swaps in the player's name.
// - `from: n` on a seat, timeline entry or red herring keeps it only for n players and up.
// - Any value can vary by size with sized({ 4: a, 6: b }): the largest key at or below
//   the group size wins.
// - Timeline `present` lists may name seats that are absent at small sizes; they are dropped.
// - Exhibits are named. Each room lists the exhibits it reads out, by size. A solution
//   line cites a clue with { room, guest: "p1" } or an exhibit with { room, exhibit: "name" }.
// - Every seat has a spoiler-free `card` (tagline, knows, wear, two facts) that guests may
//   see before the night. It sits outside `mystery`, and every card has the same shape, so
//   the culprit's card looks like anyone else's. Never name another seat in a card.
// - `faq` (see faq.mjs) holds five character questions per seat, the same for every role,
//   plus six shared rules questions. Optional per-seat overrides: `faq: { alibi: "..." }`.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { RULES, seatFaq } from "./faq.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "../../src/content/stories");
export const SIZES = [4, 5, 6, 7, 8];
export const CASES = ["manor-empty-vintage.mjs", "castle-will-at-midnight.mjs", "train-midnight-seance.mjs"];

function pick(value, n) {
  if (value && typeof value === "object" && "__sized" in value) {
    const keys = Object.keys(value.__sized).map(Number).filter((k) => k <= n).sort((a, b) => b - a);
    if (!keys.length) throw new Error(`No value for ${n} players`);
    return pick(value.__sized[keys[0]], n);
  }
  // Anything marked `from` a bigger group is left out before it is resolved.
  const absent = (v) => v && typeof v === "object" && (v.from ?? 4) > n;
  if (Array.isArray(value)) return value.filter((v) => !absent(v)).map((v) => pick(v, n));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).filter(([, v]) => !absent(v)).map(([k, v]) => [k, pick(v, n)]));
  }
  return value;
}

const seatNumber = (s) => (/^\{\{p(\d)\}\}$|^p(\d)$/.exec(s) ?? []).slice(1).find(Boolean);

export function buildSize(source, n) {
  // pick() has already dropped every seat, entry and red herring marked `from` a bigger group.
  const src = pick(source, n);
  const seats = Object.entries(src.seats);
  if (seats.length !== n) throw new Error(`${src.id}: ${seats.length} seats for ${n} players`);
  const isAtTable = (who) => {
    const seat = seatNumber(who);
    return !seat || Number(seat) <= n;
  };
  const timeline = src.timeline.map(({ id, time, roomId, event, present }) => ({
    id, time, roomId, event, present: present.filter(isAtTable),
  }));
  const exhibits = (roomId) => src.rooms.find((r) => r.roomId === roomId).exhibits.map((name) => {
    const e = src.exhibits[name];
    if (!e) throw new Error(`${src.id}: no exhibit ${name}`);
    return { name, ...e };
  });
  const cite = (line) => {
    if (line.guest) return { text: line.text, roomId: line.room, guest: `{{${line.guest}}}`, exhibit: 0 };
    const i = exhibits(line.room).findIndex((e) => e.name === line.exhibit);
    if (i < 0) throw new Error(`${src.id} at ${n}: ${line.exhibit} is not read out in ${line.room}`);
    return { text: line.text, roomId: line.room, guest: "", exhibit: i + 1 };
  };
  const characters = seats.map(([seat, s]) => ({
    guest: `{{${seat}}}`,
    surname: s.surname,
    kind: s.kind,
    roleLine: s.roleLine,
    personality: s.personality,
    secret: s.kind === "detective" ? null : s.secret,
    evening: s.kind === "guest" ? s.evening : "",
    talkAbout: s.kind === "detective" ? [] : s.talkAbout,
    ask: s.kind === "detective" ? { guest: "", question: "" } : { guest: `{{${s.ask.guest}}}`, question: s.ask.question },
    clues: s.kind === "guest"
      ? s.clues.map((x) => ({ roomId: x.room, text: x.text, timelineRef: x.ref, implicatesMurderer: !!x.hit, physical: !!x.physical }))
      : [],
    murderer: s.kind === "murderer"
      ? { whatYouDid: s.whatYouDid, coverStory: s.coverStory, tips: s.tips.map((t) => ({ roomId: t.room, text: t.text })) }
      : null,
  }));
  const cards = seats.map(([seat, s]) => {
    const { tagline, knows, wear, facts } = s.card ?? {};
    if (!tagline || !knows || !wear || facts?.length !== 2) throw new Error(`${src.id}: ${seat} needs a full card`);
    return { guest: `{{${seat}}}`, surname: s.surname, tagline, knows, wear, facts };
  });
  // The character FAQ sits beside the cards, outside `mystery`, and is only ever read on the server.
  const faq = {
    rules: RULES,
    seats: seats.map(([seat, s]) => ({ guest: `{{${seat}}}`, items: seatFaq(s) })),
  };
  return {
    id: src.id,
    title: src.title,
    teaser: src.teaser,
    settingId: src.settingId,
    mood: src.mood,
    difficulty: src.difficulty,
    victim: src.victim,
    cards,
    faq,
    mystery: {
      title: src.title,
      npcs: src.npcs,
      timeline,
      solution: { ...src.solution, howItFits: src.solution.howItFits.map(cite) },
      characters,
      detective: {
        rooms: src.rooms.map((r) => ({
          roomId: r.roomId,
          readAloud: r.readAloud,
          questions: r.questions,
          publicEvidence: exhibits(r.roomId).map((e) => ({ text: e.text, timelineRef: e.ref, implicatesMurderer: !!e.hit })),
        })),
      },
      redHerrings: src.redHerrings.map((h) => (typeof h === "string" ? h : h.text)),
    },
  };
}

export async function buildAll() {
  const files = [];
  for (const name of CASES) {
    const c = (await import(join(here, name))).default;
    for (const n of SIZES) files.push({ file: join(out, `${c.id}-${n}.json`), json: JSON.stringify(buildSize(c, n), null, 2) + "\n" });
  }
  return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check");
  const stale = [];
  for (const { file, json } of await buildAll()) {
    let old = "";
    try { old = readFileSync(file, "utf8"); } catch { /* new file */ }
    if (old === json) continue;
    if (check) stale.push(file);
    else writeFileSync(file, json);
  }
  if (stale.length) {
    console.error(`Out of date, run node scripts/stories/build.mjs:\n${stale.join("\n")}`);
    process.exit(1);
  }
}
