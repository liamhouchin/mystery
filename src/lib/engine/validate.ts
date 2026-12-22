import { guestNameMatcher } from "./guest-name";
import { publicEvidenceCount } from "./evidence";
import { ordinaryGuests, type Difficulty, type GenerationInput } from "./input";
import type { Mystery } from "./schema";

/**
 * Structural checks on a generated mystery (spec 4.4).
 *
 * Failure messages name guests and quote story text. They are for the server
 * log and for the model's correction prompt only, never for a guest's screen.
 */

export const LIMITS = {
  clueWords: 40,
  publicEvidenceWords: 40,
  tipWords: 40,
  roomReadAloudWords: 60,
  solutionReadAloudWords: 80,
  talkWords: 25,
  eveningWords: 60,
} as const;

/**
 * Word limits are told to the model exactly, but enforced with a quarter of
 * slack: a clue of 44 words plays fine, and failing it costs another minute.
 */
const over = (text: string, limit: number) => wordCount(text) > Math.ceil(limit * 1.25);

const BANNED = /\b(murderers?|killers?)\b/i;

/** How many pieces may point at the culprit in an early room. Scales with the number of clue holders. */
export function earlyCap(holders: number, roomIndex: number, difficulty: Difficulty = "classic") {
  const classic = roomIndex === 0 ? Math.max(1, Math.floor(holders / 3)) : Math.max(2, Math.floor(holders / 2));
  return difficulty === "rookie" ? classic + 1 : difficulty === "expert" ? 1 : classic;
}

export function evidenceRequirements(holders: number, difficulty: Difficulty = "classic") {
  return {
    guests: Math.min(holders, difficulty === "expert" ? 3 : 2),
    rooms: difficulty === "expert" ? 3 : difficulty === "classic" ? 2 : 1,
  };
}

export const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

export function validateMystery(m: Mystery, input: GenerationInput): string[] {
  const resolveGuest = guestNameMatcher(input.guests);
  const f: string[] = [];
  const roomIds = input.rooms.map((r) => r.id);
  const ordinary = ordinaryGuests(input);
  const timeline = new Map(m.timeline.map((t) => [t.id, t]));

  const clock = /^(?:[01]?\d|2[0-3]):[0-5]\d$/;
  const sightings = new Map<string, string>();
  const checkTime = (text: string, ref: number, label: string, witness?: string) => {
    const event = timeline.get(ref);
    if (!event) return;
    const times = [...text.matchAll(/\b(\d{1,2}:\d{2})\b(?:,?\s+you (?:were not|weren['’]t) (?:present|there)\b)?/gi)];
    const atEvent = (time: string) => time.padStart(5, "0") === event.time.padStart(5, "0");
    for (const [phrase, time] of times) {
      if (!time) continue;
      if (witness && phrase !== time) {
        // An explicit absence isn't a second sighting. Require a matching event
        // in the same room and a separate time for the witnessed fact.
        const others = m.timeline.filter(t => t.roomId === event.roomId && t.time.padStart(5, "0") === time.padStart(5, "0"));
        if (others.length && others.every(t => !t.present.some(p => resolveGuest(p) === witness)) &&
            times.some(([value]) => atEvent(value))) continue;
      } else if (atEvent(time)) continue;
      f.push(`${label} time ${time} disagrees with timeline entry ${ref} (${event.time}).`);
    }
  };
  if (!m.timeline.some(t => t.roomId === m.solution.roomId && t.time === m.solution.time &&
      t.present.some(name => resolveGuest(name) === input.murderer))) {
    f.push("Include the responsible guest in the timeline at solution.time and solution.roomId.");
  }

  // Timeline basics
  if (timeline.size !== m.timeline.length) f.push("Timeline entry ids must be unique.");
  m.timeline.forEach((t) => {
    if (!clock.test(t.time)) f.push(`Timeline entry ${t.id} needs a clock time like 9:20.`);
    for (const person of t.present) {
      const who = resolveGuest(person) ?? person.trim().toLowerCase();
      const key = `${t.time.padStart(5, "0")}:${who}`;
      const other = sightings.get(key);
      if (other && other !== t.roomId) f.push(`${person} is in two rooms at ${t.time}: ${other} and ${t.roomId}.`);
      sightings.set(key, t.roomId);
    }
    if (t.roomId !== "elsewhere" && !roomIds.includes(t.roomId)) {
      f.push(`Timeline entry ${t.id} uses unknown roomId "${t.roomId}". Use one of: ${roomIds.join(", ")}, or "elsewhere".`);
    }
  });
  if (m.npcs.length < 1 || m.npcs.length > 3) f.push(`There must be 1 to 3 npcs, not ${m.npcs.length}.`);

  // 1. Every guest exactly once, names exact
  const names = m.characters.map((c) => c.guest);
  input.guests.forEach((g) => {
    const n = names.filter((x) => x === g).length;
    if (n !== 1) f.push(`Guest "${g}" must appear exactly once in characters (found ${n}). Use the entire lobby name exactly as given.`);
  });
  names
    .filter((x) => !input.guests.includes(x))
    .forEach((x) => f.push(`"${x}" is in characters but is not a guest.`));
  const surnames = m.characters.map((c) => c.surname.trim().toLowerCase());
  if (surnames.some((s) => !s)) f.push("Every character needs a surname.");
  if (new Set(surnames).size !== surnames.length) f.push("Every character needs a different surname.");

  const byName = new Map(m.characters.map((c) => [c.guest, c]));

  // 2. Roles
  const murderers = m.characters.filter((c) => c.kind === "murderer");
  const detectives = m.characters.filter((c) => c.kind === "detective");
  if (murderers.length !== 1 || murderers[0]!.guest !== input.murderer) {
    f.push(`Exactly one character must have kind "murderer", and it must be ${input.murderer}.`);
  }
  if (detectives.length !== 1 || detectives[0]!.guest !== input.detective) {
    f.push(`Exactly one character must have kind "detective", and it must be ${input.detective}.`);
  }
  if (resolveGuest(m.solution.murderer) !== input.murderer) {
    f.push(`solution.murderer must be ${input.murderer}.`);
  }
  if (!roomIds.includes(m.solution.roomId)) {
    f.push(`solution.roomId "${m.solution.roomId}" must be one of: ${roomIds.join(", ")}.`);
  }
  if (m.solution.howItFits.length < 3 || m.solution.howItFits.length > 6) {
    f.push(`solution.howItFits must have 3 to 6 lines, not ${m.solution.howItFits.length}.`);
  }

  m.solution.howItFits.forEach((line, i) => {
    const { roomId, guest, exhibit } = line;
    const source = guest
      ? ordinary.includes(guest) && exhibit === 0 && byName.get(guest)?.clues.find(c => c.roomId === roomId)
      : m.detective.rooms.find(r => r.roomId === roomId)?.publicEvidence[exhibit - 1];
    if (!source || !source.text.trim() || !line.text.trim()) {
      f.push(`howItFits line ${i + 1} must explain a delivered clue or exhibit. Check ${roomId}, guest "${guest}", exhibit ${exhibit}.`);
    }
  });

  const det = byName.get(input.detective);
  if (det) {
    if (det.secret !== null) f.push(`The detective ${det.guest} must have secret: null.`);
    if (det.clues.length) f.push(`The detective ${det.guest} must have no clues.`);
    if (det.murderer !== null) f.push(`The detective ${det.guest} must have murderer: null.`);
  }

  // 3. Shape per room
  const sameRooms = (got: string[], what: string) => {
    if (got.length !== roomIds.length || got.some((id, i) => id !== roomIds[i])) {
      f.push(`${what} must have exactly one entry per room, in this order: ${roomIds.join(", ")} (got ${got.join(", ") || "none"}).`);
    }
  };

  const mur = byName.get(input.murderer);
  if (mur) {
    if (!mur.secret?.trim()) f.push(`${mur.guest} (the murderer) needs a secret.`);
    if (mur.clues.length) f.push(`${mur.guest} (the murderer) must have no clues; use murderer.tips instead.`);
    if (!mur.murderer) f.push(`${mur.guest} needs the murderer object.`);
    else {
      sameRooms(mur.murderer.tips.map((t) => t.roomId), `${mur.guest}'s murderer.tips`);
      mur.murderer.tips.forEach((t, i) => {
        if (over(t.text, LIMITS.tipWords)) {
          f.push(`${mur.guest}'s tip ${i + 1} is ${wordCount(t.text)} words; the limit is ${LIMITS.tipWords}.`);
        }
      });
    }
  }

  const holders = new Set<string>();
  let physical = 0;
  for (const g of ordinary) {
    const c = byName.get(g);
    if (!c) continue;
    if (c.kind !== "guest") continue; // already reported under roles
    if (!c.secret?.trim()) f.push(`${g} needs a secret.`);
    if (c.murderer !== null) f.push(`${g} must have murderer: null.`);
    sameRooms(c.clues.map((x) => x.roomId), `${g}'s clues`);

    c.clues.forEach((clue, i) => {
      const where = `${g}'s clue ${i + 1}`;
      // 4. Clues come from the timeline, and the guest was there
      checkTime(clue.text, clue.timelineRef, where, g);
      const t = timeline.get(clue.timelineRef);
      if (!t) f.push(`${where} points to timeline entry ${clue.timelineRef}, which does not exist.`);
      else if (!t.present.some((p) => resolveGuest(p) === g)) {
        f.push(`${where} points to timeline entry ${t.id}, but ${g} is not in its present list. Add ${g} to that entry or point to one ${g} witnessed.`);
      }
      if (clue.implicatesMurderer) holders.add(g);
      if (clue.physical) physical++;
      // 7. Word limit, 8. banned words
      if (over(clue.text, LIMITS.clueWords)) {
        f.push(`${where} is ${wordCount(clue.text)} words; the limit is ${LIMITS.clueWords}.`);
      }
      if (BANNED.test(clue.text)) f.push(`${where} uses the word "murderer" or "killer". Say "the one responsible" or leave it unsaid.`);
    });
  }

  // Character depth: everyone but the detective can talk for an evening.
  for (const c of m.characters) {
    if (!c.personality?.trim()) f.push(`${c.guest} needs a personality.`);
    if (c.kind === "detective") {
      if (c.talkAbout.length) f.push(`The detective ${c.guest} must have talkAbout [].`);
      if (c.ask.guest || c.ask.question) f.push(`The detective ${c.guest} must have an empty ask.`);
      if (c.evening) f.push(`The detective ${c.guest} must have an empty evening.`);
      continue;
    }
    if (c.talkAbout.length < 2 || c.talkAbout.length > 3) f.push(`${c.guest} needs 2 or 3 talkAbout points, not ${c.talkAbout.length}.`);
    c.talkAbout.forEach((t, i) => {
      if (over(t, LIMITS.talkWords)) f.push(`${c.guest}'s talkAbout ${i + 1} is ${wordCount(t)} words; the limit is ${LIMITS.talkWords}.`);
    });
    if (!c.ask.guest || !c.ask.question) f.push(`${c.guest} needs an ask.`);
    else {
      if (!input.guests.includes(c.ask.guest) || c.ask.guest === c.guest) {
        f.push(`${c.guest}'s ask.guest must be another guest's entire lobby name, not "${c.ask.guest}".`);
      }
      if (over(c.ask.question, LIMITS.talkWords)) f.push(`${c.guest}'s ask question is ${wordCount(c.ask.question)} words; the limit is ${LIMITS.talkWords}.`);
    }
    if (c.kind === "guest") {
      if (!c.evening?.trim()) f.push(`${c.guest} needs an evening.`);
      else if (over(c.evening, LIMITS.eveningWords)) f.push(`${c.guest}'s evening is ${wordCount(c.evening)} words; the limit is ${LIMITS.eveningWords}.`);
    } else if (c.evening) {
      f.push(`${c.guest} (the one responsible) must have an empty evening; their version is coverStory.`);
    }
  }

  // Detective rooms
  sameRooms(m.detective.rooms.map((r) => r.roomId), "detective.rooms");
  let publicImplicating = 0;
  m.detective.rooms.forEach((r, i) => {
    const where = `detective.rooms[${i}] (${r.roomId})`;
    const want = publicEvidenceCount(input.guests.length, i);
    if (r.publicEvidence.length !== want) {
      f.push(`${where} must have exactly ${want} publicEvidence piece(s), not ${r.publicEvidence.length}.`);
    }
    if (r.questions.length < 2 || r.questions.length > 3) {
      f.push(`${where} must have 2 or 3 questions, not ${r.questions.length}.`);
    }
    if (over(r.readAloud, LIMITS.roomReadAloudWords)) {
      f.push(`${where} readAloud is ${wordCount(r.readAloud)} words; the limit is ${LIMITS.roomReadAloudWords}.`);
    }
    if (BANNED.test(r.readAloud) || r.questions.some((q) => BANNED.test(q))) {
      f.push(`${where} uses the word "murderer" or "killer" in readAloud or questions.`);
    }
    r.publicEvidence.forEach((p, j) => {
      const at = `${where} publicEvidence ${j + 1}`;
      checkTime(p.text, p.timelineRef, at);
      if (!timeline.has(p.timelineRef)) f.push(`${at} points to timeline entry ${p.timelineRef}, which does not exist.`);
      if (over(p.text, LIMITS.publicEvidenceWords)) {
        f.push(`${at} is ${wordCount(p.text)} words; the limit is ${LIMITS.publicEvidenceWords}.`);
      }
      if (BANNED.test(p.text)) f.push(`${at} uses the word "murderer" or "killer".`);
      if (p.implicatesMurderer) publicImplicating++;
    });
  });

  // 5. Spread of evidence against the murderer
  const { guests: need, rooms: minimumRooms } = evidenceRequirements(ordinary.length, input.difficulty);
  if (new Set(m.solution.howItFits.map(line => line.roomId)).size < minimumRooms) {
    f.push(`Cite delivered evidence from at least ${minimumRooms} different rooms in solution.howItFits.`);
  }
  if (holders.size < need) {
    f.push(`At least ${need} different guests must hold a clue with implicatesMurderer: true (now ${holders.size}).`);
  }
  if (input.guests.length === 4 && publicImplicating < 1) {
    f.push("With 4 guests, at least one publicEvidence piece must have implicatesMurderer: true.");
  }

  // 5b. No early giveaway: few pieces point at the culprit before the last two rooms.
  const allClues = m.characters.flatMap((c) => c.clues);
  roomIds.slice(0, Math.max(1, roomIds.length - 2)).forEach((roomId, i) => {
    const pointers =
      allClues.filter((x) => x.roomId === roomId && x.implicatesMurderer).length +
      (m.detective.rooms[i]?.publicEvidence.filter((p) => p.implicatesMurderer).length ?? 0);
    const cap = earlyCap(ordinary.length, i, input.difficulty);
    if (pointers > cap) {
      f.push(`In room ${i + 1} (${roomId}) ${pointers} pieces of evidence point at the one responsible; at most ${cap} may this early. Move the rest to the last two rooms or point them at someone else.`);
    }
  });

  // 5c. No echoes: two guests may see the same moment from different angles,
  // but not remember it in nearly the same words.
  roomIds.forEach((roomId, i) => {
    const texts = allClues.filter((x) => x.roomId === roomId).map((x) => words(x.text));
    for (let a = 0; a < texts.length; a++)
      for (let b = a + 1; b < texts.length; b++)
        if (overlap(texts[a]!, texts[b]!) > 0.7) {
          f.push(`In room ${i + 1} (${roomId}) two guests' clues say nearly the same thing. Give each a different detail or angle.`);
          return;
        }
  });

  // 6. Physical evidence
  if (physical < 1) f.push("At least one clue must be physical evidence (physical: true).");

  // 7. Solution read-aloud
  if (over(m.solution.readAloud, LIMITS.solutionReadAloudWords)) {
    f.push(`solution.readAloud is ${wordCount(m.solution.readAloud)} words; the limit is ${LIMITS.solutionReadAloudWords}.`);
  }

  return f;
}

const words = (s: string) => new Set(s.toLowerCase().match(/[a-z0-9']+/g) ?? []);
function overlap(a: Set<string>, b: Set<string>): number {
  let same = 0;
  a.forEach((w) => { if (b.has(w)) same++; });
  return same / Math.max(1, Math.min(a.size, b.size));
}
