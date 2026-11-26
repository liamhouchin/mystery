import { publicEvidenceCount } from "./evidence";
import { ordinaryGuests, type GenerationInput } from "./input";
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
} as const;

const BANNED = /\b(murderers?|killers?)\b/i;

export const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

const firstName = (s: string) => s.trim().split(/\s+/)[0]?.toLowerCase() ?? "";

export function validateMystery(m: Mystery, input: GenerationInput): string[] {
  const f: string[] = [];
  const roomIds = input.rooms.map((r) => r.id);
  const ordinary = ordinaryGuests(input);
  const timeline = new Map(m.timeline.map((t) => [t.id, t]));

  // Timeline basics
  if (timeline.size !== m.timeline.length) f.push("Timeline entry ids must be unique.");
  m.timeline.forEach((t) => {
    if (t.roomId !== "elsewhere" && !roomIds.includes(t.roomId)) {
      f.push(`Timeline entry ${t.id} uses unknown roomId "${t.roomId}". Use one of: ${roomIds.join(", ")}, or "elsewhere".`);
    }
  });
  if (m.npcs.length < 1 || m.npcs.length > 3) f.push(`There must be 1 to 3 npcs, not ${m.npcs.length}.`);

  // 1. Every guest exactly once, names exact
  const names = m.characters.map((c) => c.guest);
  input.guests.forEach((g) => {
    const n = names.filter((x) => x === g).length;
    if (n !== 1) f.push(`Guest "${g}" must appear exactly once in characters (found ${n}). Use the first name exactly as given.`);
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
  if (firstName(m.solution.murderer) !== input.murderer.toLowerCase()) {
    f.push(`solution.murderer must be ${input.murderer}.`);
  }
  if (!roomIds.includes(m.solution.roomId)) {
    f.push(`solution.roomId "${m.solution.roomId}" must be one of: ${roomIds.join(", ")}.`);
  }
  if (m.solution.howItFits.length < 3 || m.solution.howItFits.length > 6) {
    f.push(`solution.howItFits must have 3 to 6 lines, not ${m.solution.howItFits.length}.`);
  }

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
        if (wordCount(t.text) > LIMITS.tipWords) {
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
      const t = timeline.get(clue.timelineRef);
      if (!t) f.push(`${where} points to timeline entry ${clue.timelineRef}, which does not exist.`);
      else if (!t.present.some((p) => firstName(p) === g.toLowerCase())) {
        f.push(`${where} points to timeline entry ${t.id}, but ${g} is not in its present list. Add ${g} to that entry or point to one ${g} witnessed.`);
      }
      if (clue.implicatesMurderer) holders.add(g);
      if (clue.physical) physical++;
      // 7. Word limit, 8. banned words
      if (wordCount(clue.text) > LIMITS.clueWords) {
        f.push(`${where} is ${wordCount(clue.text)} words; the limit is ${LIMITS.clueWords}.`);
      }
      if (BANNED.test(clue.text)) f.push(`${where} uses the word "murderer" or "killer". Say "the one responsible" or leave it unsaid.`);
    });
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
    if (wordCount(r.readAloud) > LIMITS.roomReadAloudWords) {
      f.push(`${where} readAloud is ${wordCount(r.readAloud)} words; the limit is ${LIMITS.roomReadAloudWords}.`);
    }
    if (BANNED.test(r.readAloud) || r.questions.some((q) => BANNED.test(q))) {
      f.push(`${where} uses the word "murderer" or "killer" in readAloud or questions.`);
    }
    r.publicEvidence.forEach((p, j) => {
      const at = `${where} publicEvidence ${j + 1}`;
      if (!timeline.has(p.timelineRef)) f.push(`${at} points to timeline entry ${p.timelineRef}, which does not exist.`);
      if (wordCount(p.text) > LIMITS.publicEvidenceWords) {
        f.push(`${at} is ${wordCount(p.text)} words; the limit is ${LIMITS.publicEvidenceWords}.`);
      }
      if (BANNED.test(p.text)) f.push(`${at} uses the word "murderer" or "killer".`);
      if (p.implicatesMurderer) publicImplicating++;
    });
  });

  // 5. Spread of evidence against the murderer
  const need = Math.min(2, ordinary.length);
  if (holders.size < need) {
    f.push(`At least ${need} different guests must hold a clue with implicatesMurderer: true (now ${holders.size}).`);
  }
  if (input.guests.length === 4 && publicImplicating < 1) {
    f.push("With 4 guests, at least one publicEvidence piece must have implicatesMurderer: true.");
  }

  // 5b. No early giveaway: before the last two rooms, at most one piece per
  // room points at the murderer. The case should build, not land at once.
  const allClues = m.characters.flatMap((c) => c.clues);
  roomIds.slice(0, Math.max(1, roomIds.length - 2)).forEach((roomId, i) => {
    const pointers =
      allClues.filter((x) => x.roomId === roomId && x.implicatesMurderer).length +
      (m.detective.rooms[i]?.publicEvidence.filter((p) => p.implicatesMurderer).length ?? 0);
    if (pointers > 1) {
      f.push(`In room ${i + 1} (${roomId}) ${pointers} pieces of evidence point at the one responsible; before the last two rooms at most 1 per room may. Move the rest to the last two rooms or point them at someone else.`);
    }
  });

  // 5c. No echoes: two guests never remember the same moment in the same room.
  roomIds.forEach((roomId, i) => {
    const refs = allClues.filter((x) => x.roomId === roomId).map((x) => x.timelineRef);
    const repeated = [...new Set(refs.filter((r, j) => refs.indexOf(r) !== j))];
    if (repeated.length) {
      f.push(`In room ${i + 1} (${roomId}) more than one guest's clue comes from timeline entry ${repeated.join(", ")}. Give each guest a different moment.`);
    }
  });

  // 6. Physical evidence
  if (physical < 1) f.push("At least one clue must be physical evidence (physical: true).");

  // 7. Solution read-aloud
  if (wordCount(m.solution.readAloud) > LIMITS.solutionReadAloudWords) {
    f.push(`solution.readAloud is ${wordCount(m.solution.readAloud)} words; the limit is ${LIMITS.solutionReadAloudWords}.`);
  }

  return f;
}
