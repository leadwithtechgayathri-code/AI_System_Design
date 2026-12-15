import { z } from "zod";
import { Comparison, Flag, Metric, ModelMix, ScenarioId } from "./vocabulary";

/**
 * A small rule language for hints, rubric points, feedback and log lines.
 * The engine evaluates these against a design's analysis and metrics.
 */
export type Condition =
  | { kind: "flag"; flag: z.infer<typeof Flag>; is?: boolean }
  | { kind: "model"; is: z.infer<typeof ModelMix> }
  | { kind: "target"; target: string; met?: boolean }
  | { kind: "scenario"; scenario: z.infer<typeof ScenarioId>; survived?: boolean }
  | {
      kind: "metric";
      metric: z.infer<typeof Metric>;
      op: z.infer<typeof Comparison>;
      value: number | string;
      scenario?: z.infer<typeof ScenarioId>;
    }
  | { kind: "notes"; minLength: number }
  | { kind: "all"; of: Condition[] }
  | { kind: "any"; of: Condition[] }
  | { kind: "not"; of: Condition };

export const Condition: z.ZodType<Condition> = z.lazy(() =>
  z.discriminatedUnion("kind", [
    z.strictObject({ kind: z.literal("flag"), flag: Flag, is: z.boolean().optional() }),
    z.strictObject({ kind: z.literal("model"), is: ModelMix }),
    z.strictObject({ kind: z.literal("target"), target: z.string(), met: z.boolean().optional() }),
    z.strictObject({
      kind: z.literal("scenario"),
      scenario: ScenarioId,
      survived: z.boolean().optional(),
    }),
    z.strictObject({
      kind: z.literal("metric"),
      metric: Metric,
      op: Comparison,
      value: z.union([z.number(), z.string()]),
      scenario: ScenarioId.optional(),
    }),
    z.strictObject({ kind: z.literal("notes"), minLength: z.int().min(0) }),
    z.strictObject({ kind: z.literal("all"), of: z.array(Condition).min(1) }),
    z.strictObject({ kind: z.literal("any"), of: z.array(Condition).min(1) }),
    z.strictObject({ kind: z.literal("not"), of: Condition }),
  ]),
);

/** Visits every condition in a tree, with its path relative to the root. */
export function walkConditions(
  cond: Condition,
  visit: (c: Condition, path: (string | number)[]) => void,
  path: (string | number)[] = [],
): void {
  visit(cond, path);
  if (cond.kind === "all" || cond.kind === "any") {
    cond.of.forEach((c, i) => walkConditions(c, visit, [...path, "of", i]));
  } else if (cond.kind === "not") {
    walkConditions(cond.of, visit, [...path, "of"]);
  }
}
