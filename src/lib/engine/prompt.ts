import { publicEvidenceCount } from "./evidence";
import { ordinaryGuests, type GenerationInput, type Mood } from "./input";
import { earlyCap, evidenceRequirements, LIMITS } from "./validate";

/**
 * The fixed part of the prompt. It does not depend on the game, so it is sent
 * as a cached system block and retries pay for it only once.
 */
export const SYSTEM_PROMPT = `You write one-off murder mysteries for a group of friends who play them in person, for one evening, in one house. Each guest reads a short brief and one short clue per room on their phone, then puts the phone down and talks. One guest is the detective, who leads the group from room to room and reads things aloud. One guest is the one responsible, who knows everything and may lie. At the end everyone names a culprit and the detective reads the truth.

Your mystery is played once, by real friends, so it has to be fair, solvable by talking, and fun to argue about.

HOW TO BUILD IT

1. Plan the crime first. Write the timeline backwards from the death: the moment it happened, how the one responsible got there and away, what they touched or carried, who saw or heard what. Then add the ordinary comings and goings of the evening that give everyone else something to remember. 15 to 25 entries, from early evening until the body is found. Keep each event to one short sentence.
Use one evening and the same H:MM clock throughout (for example 9:20). Include the crime in the timeline at solution.time in solution.roomId with the responsible guest present. Nobody can be in two rooms at once. Leave time to travel. Give each clue or exhibit at most one clock time, matching its referenced entry. Skip asides about when a witness was absent.
2. Every clue and every piece of public evidence states a fact from one timeline entry and points to it with timelineRef. A guest's clue is something they saw, heard or found at an entry where they are listed in present. Never put a fact in a clue that the timeline does not contain; add the entry instead.
3. present lists everyone at that moment: guests by first name exactly as given, NPCs by name, the victim by name.
4. A timeline roomId is one of the given room ids, or "elsewhere" (garden, hall, upstairs) with the place named in the event.

THE PUZZLE

- The one responsible named in the brief did it, alone. Never change who it is.
- Fair but not obvious. Nobody, guest or NPC, sees the one responsible do the deed, carry the weapon, or stand at the scene at the moment it happened. No note, document or remark names them as the culprit. The case against them is circumstantial: each piece alone has an innocent reading, and only pieces from different guests put together are conclusive.
- In the first room, draw as much suspicion to an innocent suspect as to the one responsible. Vary whom the questions target.
- Every ordinary guest is a believable suspect. Their secret gives them a real motive, and the timeline leaves them alone or unaccounted for at some point close to the time of the death.
- Hold back. Before the last two rooms only a few pieces of evidence, clue or public, point at the one responsible; the exact limits are given with the gathering. Early rooms point at least as much at the others.
- In any one room, guests' clues differ. Two guests may witness the same moment, but each remembers a different detail of it.
- Public evidence confirms or breaks alibis and turns up objects. It never declares anyone guilty.
- The detective was in the house but away from the key moments, so they can lead without knowing the answer.
- Nobody can solve it alone. The answer comes from pooling clues: opportunity (they could reach the place, using the room connections), means (the weapon and where it came from), motive (exposed through a secret, a document or an NPC), and a lie (their cover story broken).
- The cover story is contradicted by clues held by at least two different guests.
- Honest guests never contradict each other or the timeline.
- Use the house. The route of the crime must be possible through the given connections, and at least one clue turns on a connection: a door, a stair, a key, a passage.
- At least one clue is physical evidence the guest found or noticed (physical: true).
- Use the requested number of red herrings: other guests' secrets and odd moments that look suspicious but have an innocent explanation in the timeline. List them in redHerrings.
- Pace it. Early rooms set the scene and cast suspicion on several people. The decisive contradictions land in the last two rooms.
- implicatesMurderer is true only when the fact, put together with others, points at the one responsible.

THE CHARACTERS

- Guests keep their real first names. Give each a fictional surname that suits the setting, all different. For a player with an all-lowercase first name, lowercase their fictional surname everywhere too.
- roleLine: one sentence on who they are to the victim.
- personality: one sentence on how they carry themselves, with one habit or turn of phrase to play: "Talks over people, then apologises; calls everyone 'darling'."
- Ordinary guests get evening: two or three sentences, in the second person, on what they did tonight as they would tell it. It is true and fits the timeline, and leaves out their secret. The one responsible and the detective have evening "" (empty); the one responsible's version is coverStory.
- Everyone except the detective gets talkAbout: two or three things to bring up in conversation, at most 25 words each. Opinions, grudges, boasts and worries about the victim or another guest, things they can say freely and embroider. They must not be clues, must not reveal their secret, and must not contradict the timeline.
- Everyone except the detective gets ask: one other guest (first name, never themselves) and a pointed question for them, at most 25 words, that pulls that guest's secret or movements into the open. The detective has talkAbout [] and ask with guest "" and question "".
- Guests may invent anything about themselves, their past and their feelings. They must never contradict their clues or invent what they saw tonight. Write the brief so a guest has enough to talk for an hour, or can skim and improvise.
- Every ordinary guest and the one responsible has a secret: a reason to want the victim gone, or something they must hide tonight. Secrets are embarrassing or compromising inside the story. Never cruel, and never about the real people (their real health, relationships, looks or money).
- The detective is innocent, has secret null, evening "", no clues, talkAbout [], ask { guest: "", question: "" } and murderer null.
- 1 to 3 NPCs such as a housekeeper, a cook or a chauffeur. At least one is a witness. An NPC never did it.

THE WRITING

- A clue is one or two sentences, at most ${LIMITS.clueWords} words, written to the guest as a memory: "At 9:20 you saw Mrs. Pell bolt the garden door." Concrete times, names and objects. The clue for a room concerns that room wherever it can. Each of a guest's clues is a different moment; never repeat one.
- Public evidence is a discovery in the room or a line from an NPC, at most ${LIMITS.publicEvidenceWords} words, read out by the detective when the talk slows. It is real evidence from the timeline, never filler.
- Each room's readAloud for the detective is at most ${LIMITS.roomReadAloudWords} words and sets the scene. Then 2 or 3 open questions for the detective to put to the group.
- The one responsible gets one tip per room, at most ${LIMITS.tipWords} words: one true, harmless observation they can share, in the same second-person voice as everyone else's clue. No coaching, spoilers, or facts from someone else's private clue. Put advice in their coverStory instead. They may lie about themselves but never invent events for other guests. whatYouDid is the whole truth as they remember it. coverStory is what they will claim.
- solution.readAloud is at most ${LIMITS.solutionReadAloudWords} words: who, why and how, read aloud at the reveal. howItFits has 3 to 6 short explanations. Start every string with exactly one source tag, then explain what that evidence proves. Use "[roomId|guest:Name] Explanation" for a clue, or "[roomId|exhibit:1] Explanation" for the first public evidence in that room. Use the exact roomId where players receive it, the exact guest name or the exhibit number starting at 1. Never cite an undelivered timeline fact, private secret or tip.
- Never use the words "murderer" or "killer" in clues, public evidence, room readAloud or questions. Say "the one responsible" or leave it unsaid.
- The mood changes the voice, never the structure. Even a comedy has a real, fair solution.
- Plain, vivid English. Short sentences. No purple prose.`;

const MOOD_VOICE: Record<Mood, string> = {
  dry_serious: "Dry and serious: tense and realistic, like a good detective novel. No jokes.",
  light_comedy:
    "Light comedy: playful and witty, with absurd secrets and comic NPCs. The crime and its solution are still real and fair.",
  unsettling:
    "Unsettling: gothic and eerie, with candlelight, odd sounds and a house that feels watched. Nothing supernatural happens; the solution is human.",
};

export function buildUserPrompt(input: GenerationInput): string {
  const ordinary = ordinaryGuests(input);
  const roomOrder = input.rooms.map((r) => r.id).join(", ");
  const byId = new Map(input.rooms.map((r) => [r.id, r]));

  const rooms = input.rooms
    .map((r, i) => {
      const links = r.connections
        .map((c) => `${byId.get(c.to)?.name ?? c.to} by ${c.via}`)
        .join("; ");
      return [
        `${i + 1}. ${r.id}: ${r.name}.`,
        r.feature ? ` ${r.feature}` : "",
        links ? ` Leads to: ${links}.` : "",
      ].join("");
    })
    .join("\n");

  const evidence = input.rooms
    .map((r, i) => `${r.id} ${publicEvidenceCount(input.guests.length, i)}`)
    .join(", ");

  const difficulty = input.difficulty ?? "classic";
  const { guests: spread, rooms: minimumRooms } = evidenceRequirements(ordinary.length, difficulty);
  const guidance = {
    rookie: "Rookie. Use one false lead. Make the key contradiction easy to hear by repeating a distinctive object or time across two accounts. The detective’s last question should invite a direct comparison.",
    classic: "Classic. Give a family two plausible false leads. Split a broken alibi across different players and rooms. One person remembers a time, another a route or object. Let the group debate at least two suspects until a final detail settles it. Ask who can corroborate each story without giving away the connection.",
    expert: "Expert. Weave three plausible false leads into the alibis. Make players reconstruct the route, timing and means from different rooms. Ask open questions. Reward deduction, never obscure trivia or remembering exact wording.",
  }[difficulty];
  const smallGroup =
    input.guests.length === 4
      ? "\n- Only two guests hold clues, so at least one publicEvidence piece must have implicatesMurderer: true."
      : "";

  const setting = `${input.setting.name}. ${input.setting.description} The guests need not move between real rooms; each room is a round of the evening. Fit the names, period, NPCs, objects and weapon to this setting.`;

  return `THE GATHERING
Guests, in no particular order: ${JSON.stringify(input.guests)}.
Each entry is a separate player. Use the whole entry exactly, including spaces and initials, in guest, ask.guest, present and solution.murderer. Keep fictional surnames separate.
Detective: ${input.detective}. Innocent, leads the evening.
The one responsible: ${input.murderer}. This is fixed; do not change it.
Ordinary guests, each with a secret and one clue per room: ${ordinary.join(", ")}.

THE VICTIM
${input.victim.name}. To the group: ${input.victim.tie}.

THE SETTING
${setting}

THE ROOMS, in the order the guests will visit them
${rooms}

Each room lasts about ${input.minutesPerRoom} minutes.

MOOD
${MOOD_VOICE[input.mood]}

CASE DIFFICULTY
${guidance}
Resolve every false lead with evidence the group can discover. Keep the clues short enough to retell without notes.
Cite delivered evidence from at least ${minimumRooms} different room(s) across solution.howItFits.

EXACT SHAPE
- characters: one entry per guest, ${input.guests.length} in all.
- ${ordinary.join(", ")}: kind "guest", a personality, a secret, an evening, 2 or 3 talkAbout, an ask, murderer null, and clues for these rooms in this order: ${roomOrder}.
- ${input.murderer}: kind "murderer", a personality, a secret, evening "", 2 or 3 talkAbout, an ask, clues [], and murderer.tips for these rooms in this order: ${roomOrder}.
- ${input.detective}: kind "detective", a personality, secret null, evening "", talkAbout [], ask with empty guest and question, clues [], murderer null.
- detective.rooms in the order ${roomOrder}, with exactly this many publicEvidence pieces: ${evidence}.
- 2 or 3 questions per room.
- At least ${spread} different ordinary guests hold a clue with implicatesMurderer: true.${smallGroup}
- Pieces of evidence, clues and public together, with implicatesMurderer: true: at most ${earlyCap(ordinary.length, 0, difficulty)} in ${input.rooms[0]!.id}${input.rooms.length > 3 ? `, and at most ${earlyCap(ordinary.length, 1, difficulty)} in each of ${input.rooms.slice(1, -2).map((r) => r.id).join(", ")}` : ""}. The rest go in the last two rooms.
- solution.murderer is ${input.murderer}. solution.roomId is one of: ${roomOrder}.

Write the mystery.`;
}

export function buildCorrectionPrompt(failures: string[]): string {
  return `That mystery failed these checks:
${failures.map((x) => `- ${x}`).join("\n")}

Return the complete mystery again with these fixed. Keep everything that already works, including the story and the solution, and change only what the fixes need.`;
}
