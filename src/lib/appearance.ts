export const accessories = ["None", "Letter", "Lens", "Key", "Watch"] as const;
export type Appearance = { portrait: number; accessory: number; selfieId?: string };
export const portraitCount = 8;
