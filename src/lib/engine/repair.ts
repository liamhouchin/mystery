import { publicEvidenceCount } from "./evidence";
import type { GenerationInput } from "./input";
import type { Mystery } from "./schema";

/**
 * Fixes small, mechanical faults in place before the checks run, so they do
 * not cost another call to the model (about a minute each). Nothing here
 * changes who did it, what anyone saw, or how the puzzle works.
 */
export function repairMystery(m: Mystery, input: GenerationInput): Mystery {
  const firstName = (s: string) => s.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
  const timeline = new Map(m.timeline.map((t) => [t.id, t]));

  // A guest's first name used in a different case, or with a surname attached.
  for (const c of m.characters) {
    const match = input.guests.find((g) => g.toLowerCase() === firstName(c.guest));
    if (match) c.guest = match;
    const to = input.guests.find((g) => g.toLowerCase() === firstName(c.ask.guest));
    if (to) c.ask.guest = to;
  }

  // A clue from a moment the guest witnessed, but the guest was left off the list.
  for (const c of m.characters) {
    for (const clue of c.clues) {
      const t = timeline.get(clue.timelineRef);
      if (t && !t.present.some((p) => firstName(p) === c.guest.toLowerCase())) t.present.push(c.guest);
    }
  }

  // Too many questions, lines or public pieces: keep the first ones, but keep
  // any piece the small-group rule depends on.
  m.detective.rooms.forEach((r, i) => {
    if (r.questions.length > 3) r.questions = r.questions.slice(0, 3);
    const want = publicEvidenceCount(input.guests.length, i);
    if (r.publicEvidence.length > want) {
      const sorted = [...r.publicEvidence].sort((a, b) => Number(b.implicatesMurderer) - Number(a.implicatesMurderer));
      const keep = new Set(sorted.slice(0, want));
      r.publicEvidence = r.publicEvidence.filter((p) => keep.has(p));
    }
  });
  if (m.solution.howItFits.length > 6) m.solution.howItFits = m.solution.howItFits.slice(0, 6);
  for (const c of m.characters) if (c.talkAbout.length > 3) c.talkAbout = c.talkAbout.slice(0, 3);

  // Roles the model filled in but should have left empty.
  for (const c of m.characters) {
    if (c.kind === "detective") {
      c.secret = null;
      c.evening = "";
      c.ask = { guest: "", question: "" };
      c.talkAbout = [];
      c.clues = [];
      c.murderer = null;
    } else if (c.kind === "murderer") {
      c.evening = "";
      c.clues = [];
    } else {
      c.murderer = null;
    }
  }

  // The words a guest must never see. Phrased so the sentence still reads.
  const soften = (s: string) =>
    s
      .replace(/\b(a|an|the) (murderer|killer)\b/gi, "the one responsible")
      .replace(/\b(murderers|killers)\b/gi, "those responsible")
      .replace(/\b(murderer|killer)\b/gi, "the one responsible");
  for (const c of m.characters) {
    c.clues.forEach((x) => { x.text = soften(x.text); });
    c.talkAbout = c.talkAbout.map(soften);
  }
  m.detective.rooms.forEach((r) => {
    r.readAloud = soften(r.readAloud);
    r.questions = r.questions.map(soften);
    r.publicEvidence.forEach((p) => { p.text = soften(p.text); });
  });

  return m;
}
