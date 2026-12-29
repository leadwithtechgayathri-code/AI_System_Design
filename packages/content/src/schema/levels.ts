import { z } from "zod";
import { LevelId } from "./problem";

export const Levels = z.strictObject({
  $schema: z.string().optional(),
  levels: z
    .array(
      z.strictObject({
        id: LevelId,
        name: z.string().min(1),
        scale: z.string().min(1),
        /** What a learner can do after this level, shown on the learning path. */
        goal: z.string().min(1),
        /** Problems passed (score at the pass mark or above) needed out of the level's problems. */
        pass: z.strictObject({ problems: z.int().min(0), of: z.int().positive() }),
      }),
    )
    .length(LevelId.options.length)
    .refine((ls) => new Set(ls.map((l) => l.id)).size === ls.length, "each level id appears once"),
});
export type Levels = z.infer<typeof Levels>;
