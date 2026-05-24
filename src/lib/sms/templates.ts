import type { Mystery } from "@/lib/schemas/mystery";

type CharacterBrief = Mystery["characters"][number];

export type PlayerRow = {
  id: string;
  name: string;
  phone: string;
  is_murderer: boolean;
  character: CharacterBrief | null;
};

// REQ-32: Non-murderer initial SMS — character name, one-liner, secret,
// first room clue, floor plan link (D-07).
export function buildInitialSms(
  player: PlayerRow,
  mystery: Mystery,
  floorPlanUrl: string,
): string {
  const char = mystery.characters.find((c) => c.player_name === player.name);
  if (!char) throw new Error(`Character not found for player ${player.name}`);
  const firstRoomClue =
    mystery.drip_schedule
      .find((r) => r.room === 1)
      ?.per_player.find((p) => p.player_name === player.name)?.clue ?? "";
  return [
    `WHODUNIT — You are: ${char.player_name}`,
    char.character_one_liner,
    `Your secret: ${char.secret}`,
    `Starting clue: ${firstRoomClue}`,
    `Floor plan: ${floorPlanUrl}`,
  ].join("\n\n");
}

// REQ-33: Murderer initial SMS — full brief per D-04 (murderer gets everything
// upfront and receives no drip messages).
export function buildMurdererSms(
  player: PlayerRow,
  mystery: Mystery,
  floorPlanUrl: string,
): string {
  const char = mystery.characters.find((c) => c.player_name === player.name);
  if (!char || !char.murderer_only) {
    throw new Error(`Murderer brief not found for ${player.name}`);
  }
  const m = char.murderer_only;
  return [
    `WHODUNIT — You are: ${char.player_name} — THE MURDERER`,
    char.character_one_liner,
    `Your secret: ${char.secret}`,
    `Method: ${m.method}`,
    `Escape route: ${m.escape_route}`,
    `What to say:\n${m.what_to_say.map((s, i) => `${i + 1}. ${s}`).join("\n")}`,
    `Remember: ${m.behavioural_note}`,
    `Floor plan: ${floorPlanUrl}`,
  ].join("\n\n");
}

// REQ-36: Drip SMS exact format.
export function buildDripSms(
  characterName: string,
  roomName: string,
  clue: string,
): string {
  return `${characterName} — moving to ${roomName}. Here's something you remember: ${clue}`;
}
