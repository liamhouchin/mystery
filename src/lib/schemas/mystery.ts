import { z } from "zod";

export const MysterySchema = z.object({
  mystery_title: z.string(),
  crime_timeline: z.object({
    sequence: z.array(
      z.object({
        time: z.string(),
        event: z.string(),
        witnesses: z.array(z.string()),
      }),
    ),
    all_npcs: z.array(
      z.object({
        name: z.string(),
        description: z.string(),
      }),
    ),
  }),
  drip_schedule: z.array(
    z.object({
      room: z.number(),
      per_player: z.array(
        z.object({
          player_name: z.string(),
          clue: z.string(),
        }),
      ),
    }),
  ),
  characters: z.array(
    z.object({
      player_name: z.string(),
      character_one_liner: z.string(),
      secret: z.string(),
      what_you_know: z.array(z.string()),
      is_murderer: z.boolean(),
      murderer_only: z
        .object({
          method: z.string(),
          escape_route: z.string(),
          what_to_say: z.array(z.string()),
          behavioural_note: z.string(),
        })
        .optional(),
    }),
  ),
  host_script: z.object({
    rooms: z.array(
      z.object({
        room_number: z.number(),
        read_aloud: z.string(),
        discussion_prompts: z.array(z.string()),
        move_cue: z.string(),
      }),
    ),
    cheat_sheet: z.object({
      murderer: z.string(),
      method: z.string(),
      key_clues: z.array(z.string()),
      red_herrings: z.array(z.string()),
      all_secrets: z.array(
        z.object({
          player: z.string(),
          secret: z.string(),
        }),
      ),
    }),
  }),
});

export type Mystery = z.infer<typeof MysterySchema>;
