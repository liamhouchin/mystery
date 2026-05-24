import { z } from "zod";

export const PlayerSchema = z.object({
  name: z.string().min(1, "Name required"),
  phone: z
    .string()
    .regex(/^\+?[1-9]\d{7,14}$/, "Valid international phone required"),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  isOrganiser: z.boolean(),
  cannotBeMurderer: z.boolean(),
});

export const Step1Schema = z
  .object({
    players: z
      .array(PlayerSchema)
      .min(4, "At least 4 players required")
      .max(8, "Maximum 8 players"),
  })
  .refine((data) => data.players.filter((p) => p.isOrganiser).length === 1, {
    message: "Exactly one player must be the organiser",
  });

export const Step2Schema = z.object({
  templateId: z.string().min(1, "Select a template"),
  tone: z.enum(["dry_serious", "light_comedy", "spooky", "family_friendly"]),
  playStyle: z.enum(["act_as_yourselves", "dress_up_in_character"]),
  contentRestrictions: z.array(z.string()),
});

export const Step3Schema = z.object({
  victimName: z.string().min(1, "Victim name required"),
  victimDescription: z.string().min(10, "At least 10 characters").max(200),
  victimConnection: z.string().min(10, "At least 10 characters").max(200),
});

export const Step4Schema = z.object({
  duration: z.union([z.literal(45), z.literal(60), z.literal(90)]),
  difficulty: z.enum(["Easy", "Medium", "Hard"]),
});

export const SetupConfigSchema = z.object({
  players: z.array(PlayerSchema).min(4).max(8),
  location: Step2Schema,
  victim: Step3Schema,
  settings: Step4Schema,
  organiserEmail: z.string().email().optional().or(z.literal("")),
});

export type Player = z.infer<typeof PlayerSchema>;
export type SetupConfig = z.infer<typeof SetupConfigSchema>;
