import { z } from "zod";
import { ComponentKind, Id, LlmTier, Point, ScenarioId } from "./vocabulary";

const text = z.string().min(1);
/** Pause after the step, so learners can read and watch. */
const pause = { waitMs: z.int().min(0).default(0) };

/**
 * One step of the guided run. Components added during the run are named with `as` and
 * referred to by that name later; starting components by their ids.
 */
export const GuidedStep = z.discriminatedUnion("do", [
  z.strictObject({ do: z.literal("say"), title: text, text, ...pause }),
  z.strictObject({ do: z.literal("run"), scenario: ScenarioId, ...pause }),
  z.strictObject({
    do: z.literal("add"),
    kind: ComponentKind.exclude(["client"]),
    tier: LlmTier.optional(),
    at: Point,
    as: Id,
    ...pause,
  }),
  z.strictObject({ do: z.literal("connect"), from: Id, to: Id, ...pause }),
  z.strictObject({ do: z.literal("disconnect"), from: Id, to: Id, ...pause }),
  z.strictObject({ do: z.literal("move"), node: Id, to: Point, ...pause }),
  z.strictObject({ do: z.literal("setTier"), node: Id, tier: LlmTier, ...pause }),
  z.strictObject({ do: z.literal("submit"), notes: text }),
]);
export type GuidedStep = z.infer<typeof GuidedStep>;

export const GuidedRun = z.strictObject({ steps: z.array(GuidedStep).min(1) });
