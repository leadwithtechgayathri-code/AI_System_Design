import { z } from "zod";
import { LevelId } from "./problem";

export const Levels = z.strictObject({
  $schema: z.string().optional(),
  levels: z
    .array(z.strictObject({ id: LevelId, name: z.string().min(1), scale: z.string().min(1) }))
    .length(LevelId.options.length)
    .refine((ls) => new Set(ls.map((l) => l.id)).size === ls.length, "each level id appears once"),
});
export type Levels = z.infer<typeof Levels>;
