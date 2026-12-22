import { z } from "zod";

/**
 * The mystery the model writes, as structured output.
 *
 * Field order matters: the model writes top to bottom, so the timeline and the
 * solution come before anything a guest sees. That makes it plan the crime
 * first and derive every clue from it.
 *
 * Length and count limits are not expressed here. Structured outputs accept
 * only a subset of JSON Schema, so limits are enforced by validate.ts and fed
 * back to the model on retry.
 */
export const MysterySchema = z.object({
  title: z.string(),
  npcs: z.array(z.object({ name: z.string(), role: z.string() })),
  timeline: z.array(
    z.object({
      id: z.number().int(),
      time: z.string(),
      roomId: z.string(),
      event: z.string(),
      present: z.array(z.string()),
    }),
  ),
  solution: z.object({
    murderer: z.string(),
    motive: z.string(),
    method: z.string(),
    weapon: z.string(),
    time: z.string(),
    roomId: z.string(),
    readAloud: z.string(),
    howItFits: z.array(z.object({
      text: z.string(),
      roomId: z.string(),
      guest: z.string(), // exact clue holder, or empty for a numbered public exhibit
      exhibit: z.number().int(),
    })),
  }),
  characters: z.array(
    z.object({
      guest: z.string(),
      surname: z.string(),
      kind: z.enum(["guest", "murderer", "detective"]),
      roleLine: z.string(),
      personality: z.string(),
      secret: z.string().nullable(),
      evening: z.string(), // "" for the detective and the one responsible
      talkAbout: z.array(z.string()),
      ask: z.object({ guest: z.string(), question: z.string() }), // both "" for the detective
      clues: z.array(
        z.object({
          roomId: z.string(),
          text: z.string(),
          timelineRef: z.number().int(),
          implicatesMurderer: z.boolean(),
          physical: z.boolean(),
        }),
      ),
      murderer: z
        .object({
          whatYouDid: z.string(),
          coverStory: z.string(),
          tips: z.array(z.object({ roomId: z.string(), text: z.string() })),
        })
        .nullable(),
    }),
  ),
  detective: z.object({
    rooms: z.array(
      z.object({
        roomId: z.string(),
        readAloud: z.string(),
        questions: z.array(z.string()),
        publicEvidence: z.array(
          z.object({
            text: z.string(),
            timelineRef: z.number().int(),
            implicatesMurderer: z.boolean(),
          }),
        ),
      }),
    ),
  }),
  redHerrings: z.array(z.string()),
});

export type Mystery = z.infer<typeof MysterySchema>;
export type Character = Mystery["characters"][number];
