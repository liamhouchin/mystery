import type { Mystery } from "@/lib/schemas/mystery";
import type { SetupConfig } from "@/lib/schemas/setup-form";

export type ValidationResult =
  | { ok: true; failures: [] }
  | { ok: false; failures: string[] };

// REQ-23: Murderer not in exclusion list
function checkMurdererNotExcluded(
  mystery: Mystery,
  config: SetupConfig,
): string[] {
  const murderer = mystery.characters.find((c) => c.is_murderer);
  if (!murderer) return ["REQ-23: No murderer character found in mystery"];
  const excludedNames = config.players
    .filter((p) => p.cannotBeMurderer)
    .map((p) => p.name.toLowerCase());
  if (excludedNames.includes(murderer.player_name.toLowerCase())) {
    return [
      `REQ-23: Murderer "${murderer.player_name}" is in the exclusion list`,
    ];
  }
  return [];
}

// REQ-24: >= 2 distinct players' clues reference murderer's movements
function checkMurdererClueSpread(mystery: Mystery): string[] {
  const murderer = mystery.characters.find((c) => c.is_murderer);
  if (!murderer) return [];
  const murderName = murderer.player_name.toLowerCase();
  const playersWithMurdererClue = new Set(
    mystery.drip_schedule
      .flatMap((r) => r.per_player)
      .filter((c) => c.clue.toLowerCase().includes(murderName))
      .map((c) => c.player_name),
  );
  if (playersWithMurdererClue.size < 2) {
    return [
      `REQ-24: Only ${playersWithMurdererClue.size} player(s) have clues referencing murderer (need >= 2)`,
    ];
  }
  return [];
}

// REQ-25: >= 1 clue references a physical object/evidence at the crime scene
function checkPhysicalClue(mystery: Mystery): string[] {
  const physicalTerms =
    /found|saw|noticed|discovered|evidence|clue|item|object|stain|mark|trace|weapon/i;
  const hasPhysical = mystery.drip_schedule
    .flatMap((r) => r.per_player)
    .some((c) => physicalTerms.test(c.clue));
  return hasPhysical
    ? []
    : ["REQ-25: No clue references a physical crime-scene object"];
}

// REQ-26: No single player holds > 50% of all clues
function checkNobodySolvesAlone(mystery: Mystery): string[] {
  const cluesByPlayer: Record<string, number> = {};
  mystery.drip_schedule
    .flatMap((r) => r.per_player)
    .forEach((c) => {
      cluesByPlayer[c.player_name] = (cluesByPlayer[c.player_name] ?? 0) + 1;
    });
  const total = Object.values(cluesByPlayer).reduce((a, b) => a + b, 0);
  if (total === 0) return ["REQ-26: No clues found in drip schedule"];
  const maxShare = Math.max(...Object.values(cluesByPlayer)) / total;
  return maxShare > 0.5
    ? [
        `REQ-26: One player holds ${Math.round(maxShare * 100)}% of clues (max 50%)`,
      ]
    : [];
}

// REQ-27: Every NPC name appears in every player character's what_you_know
function checkNpcsInAllBriefs(mystery: Mystery): string[] {
  const failures: string[] = [];
  const npcNames = mystery.crime_timeline.all_npcs.map((n) => n.name);
  mystery.characters.forEach((char) => {
    const briefText = char.what_you_know.join(" ");
    npcNames.forEach((npc) => {
      if (!briefText.includes(npc)) {
        failures.push(
          `REQ-27: NPC "${npc}" not mentioned in ${char.player_name}'s brief`,
        );
      }
    });
  });
  return failures;
}

// REQ-28: Structural proxy for timeline consistency — flag suspiciously short
// knowledge entries that suggest placeholder text. Full semantic check requires
// an LLM-based pass and is out of scope for Phase 1.
function checkTimelineConsistency(mystery: Mystery): string[] {
  const failures: string[] = [];
  mystery.characters.forEach((char) => {
    char.what_you_know.forEach((knowledge, idx) => {
      if (knowledge.trim().length < 10) {
        failures.push(
          `REQ-28: ${char.player_name} knowledge[${idx}] is suspiciously short: "${knowledge}"`,
        );
      }
    });
  });
  return failures;
}

export function validateMystery(
  mystery: Mystery,
  config: SetupConfig,
): ValidationResult {
  const failures = [
    ...checkMurdererNotExcluded(mystery, config),
    ...checkMurdererClueSpread(mystery),
    ...checkPhysicalClue(mystery),
    ...checkNobodySolvesAlone(mystery),
    ...checkNpcsInAllBriefs(mystery),
    ...checkTimelineConsistency(mystery),
  ];
  return failures.length === 0
    ? { ok: true, failures: [] }
    : { ok: false, failures };
}
