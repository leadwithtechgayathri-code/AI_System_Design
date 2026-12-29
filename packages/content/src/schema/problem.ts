import { z } from "zod";
import { Condition } from "./condition";
import { Design } from "./design";
import { GuidedRun } from "./guided";
import { checkProblem } from "./problem-checks";
import {
  ComponentKind,
  Comparison,
  Id,
  LlmTier,
  Metric,
  Point,
  ScenarioId,
  Template,
} from "./vocabulary";

export const LevelId = z.enum(["L0", "L1", "L2", "L3", "L4"]);
export const ProblemType = z.enum([
  "Build",
  "Fix",
  "Scale",
  "Cut the cost",
  "Survive the incident",
  "Trade-off duel",
  "Interview mode",
]);

const text = z.string().min(1);
const list = z.array(text).min(1);

/** A message shown when its condition holds; with no condition it always applies. */
export const Message = z.strictObject({ if: Condition.optional(), text: Template });

const Bar = z.discriminatedUnion("kind", [
  /** Fill = min(1, value ÷ max + offset). The marker defaults to the target value ÷ max. */
  z.strictObject({
    kind: z.literal("linear"),
    max: z.number().positive(),
    offset: z.number().default(0),
    marker: z.number().min(0).max(1).optional(),
  }),
  /** Fill per text value, e.g. Low / High. */
  z.strictObject({
    kind: z.literal("levels"),
    levels: z.record(z.string(), z.number().min(0).max(1)),
    marker: z.number().min(0).max(1),
  }),
]);

export const Target = z.strictObject({
  id: Id,
  metric: Metric,
  label: text,
  targetText: text,
  op: Comparison,
  value: z.union([z.number(), z.string()]),
  format: z.enum(["seconds", "inr", "percent", "text"]),
  bar: Bar,
});
export type Target = z.infer<typeof Target>;

export const StressTest = z.strictObject({
  id: ScenarioId.exclude(["normal"]),
  label: text,
  description: text,
  trafficMultiplier: z.number().min(1).default(1),
  largeProviderDown: z.boolean().default(false),
  maliciousShare: z.number().min(0).max(1).default(0),
  surviveWhen: Condition,
  survived: z.array(Message).min(1),
  failed: z.array(Message).min(1),
});

export const PointRule = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("fixed"), points: z.number().min(0) }),
  z.strictObject({
    kind: z.literal("when"),
    if: Condition,
    points: z.number().min(0),
    else: z.number().min(0).default(0),
  }),
  /** points × targets met ÷ number of targets. */
  z.strictObject({ kind: z.literal("targetsShare"), points: z.number().min(0) }),
  /** The first band whose condition holds wins. */
  z.strictObject({
    kind: z.literal("bands"),
    bands: z.array(z.strictObject({ if: Condition, points: z.number().min(0) })).min(1),
    else: z.number().min(0).default(0),
  }),
]);
export type PointRule = z.infer<typeof PointRule>;

export const Dimension = z.strictObject({
  id: Id,
  label: text,
  max: z.number().positive(),
  rules: z.array(PointRule).min(1),
});

const ReferenceCase = z.strictObject({
  scenario: ScenarioId,
  notes: z.string().optional(),
  expect: z
    .strictObject({
      avgSeconds: z.number().optional(),
      cost: z.number().optional(),
      hall: z.string().optional(),
      errPct: z.number().optional(),
      errBelowPct: z.number().optional(),
      score: z.number().optional(),
    })
    .refine((e) => Object.keys(e).length > 0, "give at least one expected value"),
});

export const ProblemShape = z.strictObject({
  $schema: z.string().optional(),
  // 1. Header
  id: Id,
  title: text,
  level: LevelId,
  type: ProblemType,
  minutes: z.int().positive(),
  /** Position within its level on the learning path. */
  order: z.int().positive(),
  /** One line for the learning path card. */
  summary: text,
  /** What the learner will be able to do afterwards. */
  learn: list,
  // 2. Scenario
  scenario: text,
  // 3–4. Requirements
  requirements: z.strictObject({
    functional: list,
    traffic: z.strictObject({
      usersPerDay: z.number().positive(),
      questionsPerUser: z.number().positive(),
      monthlyRequests: z.number().positive(),
      peakRps: z.number().positive(),
    }),
    targets: z.array(Target).min(1),
  }),
  // 5. Constraints that decide the technique
  constraints: list,
  // 6. How an engineer thinks
  engineerThinks: list,
  // 7. Starting canvas
  canvas: z.strictObject({
    start: Design,
    subtitles: z.partialRecord(ComponentKind, z.string()).default({}),
    /** First guidance message on the canvas. */
    intro: z.strictObject({ title: text, text }),
    resetMessage: text,
  }),
  // 8. Component palette
  palette: z
    .array(
      z.strictObject({
        kind: ComponentKind.exclude(["client"]),
        tier: LlmTier.optional(),
        slot: Point,
      }),
    )
    .min(1),
  // 9. Simulation scenario
  simulation: z.strictObject({
    stressTests: z.array(StressTest).min(1),
    log: z.array(
      z.strictObject({
        if: Condition.optional(),
        tone: z.enum(["ok", "no", "info"]),
        text: Template,
      }),
    ),
  }),
  // 10. Pass criteria
  pass: z.strictObject({
    targetsWeight: z.number().min(0),
    rubricWeight: z.number().min(0),
    passScore: z.number().min(0).max(100),
  }),
  // 11. Rubric
  rubric: z.array(Dimension).min(1),
  // 12. Tiered hints
  hints: z.strictObject({
    max: z.int().min(0),
    /** Hint given when no hint's condition holds. */
    fallback: Id,
    items: z.array(z.strictObject({ id: Id, title: text, text, when: Condition })),
  }),
  // 13. Reference designs
  reference: z.strictObject({
    rows: z
      .array(
        z
          .strictObject({
            label: text,
            reference: z.string().default("✓ Included"),
            /** true: always present; a condition: present when it holds. */
            yours: z.union([z.literal(true), Condition]).optional(),
            /** Fixed text in the "Yours" column instead of Included / Missing. */
            yoursText: z.string().optional(),
          })
          .refine((r) => (r.yours === undefined) !== (r.yoursText === undefined), {
            message: "give either yours (true or a condition) or yoursText, not both",
          }),
      )
      .min(1),
    note: text,
    designs: z.array(
      z.strictObject({ id: Id, label: text, design: Design, cases: z.array(ReferenceCase).min(1) }),
    ),
  }),
  // 14. Debrief
  debrief: z.strictObject({
    passHeadline: text,
    failHeadline: text,
    works: z.array(Message),
    worksFallback: text,
    gaps: z.array(Message),
    senior: z.array(Message),
    /** The first that applies is asked; `answer` is a sample answer to compare with. */
    followUp: z.array(Message.extend({ answer: text })).min(1),
  }),
  // 15. Level variants
  variants: z.array(z.strictObject({ level: LevelId, summary: text })).default([]),
  // Guided run: a scripted walkthrough to a passing design (optional).
  guidedRun: GuidedRun.optional(),
});
export const Problem = ProblemShape.superRefine(checkProblem);
export type Problem = z.infer<typeof Problem>;
export type ProblemInput = z.input<typeof Problem>;
