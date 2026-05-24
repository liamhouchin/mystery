import type { SetupConfig } from "@/lib/schemas/setup-form";

const DIFFICULTY_INSTRUCTIONS: Record<string, string> = {
  Easy: "3 clues per player total across all rooms, 0 red herrings, obvious alibi gap",
  Medium:
    "4 clues per player total, 1 red herring in the drip schedule, alibi gap requires 2-player cross-reference",
  Hard: "4 clues per player total, 2 red herrings, murderer's alibi appears solid until a late-room revelation",
};

const TONE_INSTRUCTIONS: Record<string, string> = {
  dry_serious: "Serious, tense, realistic tone. No comedy.",
  light_comedy: "Light and comedic tone. Playful, not dark.",
  spooky: "Atmospheric and unsettling. Gothic undertones.",
  family_friendly:
    "Warm, playful, suitable for all ages. Victim disappears rather than dies.",
};

export function buildSystemPromptText(config: SetupConfig): string {
  const playerList = config.players
    .map((p) => `- ${p.name}${p.cannotBeMurderer ? " (CANNOT be the murderer)" : ""}`)
    .join("\n");

  const playStyleNote =
    config.location.playStyle === "dress_up_in_character"
      ? "Players will dress in character — costume hints in character briefs are welcome."
      : "Players act as themselves — keep character briefs grounded.";

  const restrictionsLine =
    config.location.contentRestrictions.length > 0
      ? `\n9. Content restrictions: ${config.location.contentRestrictions.join(", ")}. Avoid these themes.`
      : "";

  return `You are a murder mystery game designer.

CRITICAL RULES:
1. Build the crime timeline FIRST (backwards from the murder). Derive all character knowledge from this timeline only. Never invent knowledge independently. (D-02)
2. Every character brief (what_you_know) must list ALL people in the house — both players and NPCs — with names and one-line descriptions. (D-09)
3. No single player can solve the mystery alone. Distribute clues so collaboration is required.
4. Use the players' ACTUAL first names as the player_name fields in characters[] and drip_schedule[].per_player[].
5. The victim (${config.victim.victimName}) is ALWAYS an NPC — never assign a player as the victim.
6. Tone: ${TONE_INSTRUCTIONS[config.location.tone] ?? "Balanced tone."}
7. Play style: ${playStyleNote}
8. Difficulty: ${DIFFICULTY_INSTRUCTIONS[config.settings.difficulty]}${restrictionsLine}
10. Game duration: ${config.settings.duration} minutes across 4 rooms (${Math.round(config.settings.duration / 4)} min/room).

PLAYERS (${config.players.length}):
${playerList}`;
}

export function buildUserPrompt(config: SetupConfig): string {
  const playerList = config.players
    .map((p) => `- ${p.name}${p.cannotBeMurderer ? " (CANNOT be the murderer)" : ""}`)
    .join("\n");

  return `Generate a murder mystery for this group.

PLAYERS (${config.players.length} people):
${playerList}

VICTIM:
Name: ${config.victim.victimName}
Description: ${config.victim.victimDescription}
Connection to group: ${config.victim.victimConnection}

Return the complete mystery JSON matching the required schema exactly. Use 4 rooms in the drip_schedule and host_script.`;
}
