import { z } from "zod";
import { LevelId } from "./problem";
import { ComponentKind, Id, LlmTier, ModelMix } from "./vocabulary";

const text = z.string().min(1);

/** A stop on the journey; a `timed` stop takes its duration from the component catalogue. */
const Stop = z.strictObject({
  kind: ComponentKind,
  tier: LlmTier.optional(),
  title: text,
  text,
  timed: z.boolean().default(false),
});

/** A design to compare: the usual path from Users to the model, with extra parts on it. */
const Choice = z.strictObject({
  label: text,
  /** Which model answers: one size, or both behind a router ("mix"). */
  model: ModelMix,
  parts: z.array(ComponentKind.exclude(["client", "app", "llm"])).default([]),
  /** Busiest moment, when it differs from the block's traffic. */
  peakRps: z.number().positive().optional(),
  text,
});
export type Choice = z.infer<typeof Choice>;

export const LessonBlock = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("text"),
    title: text.optional(),
    paragraphs: z.array(text).min(1),
  }),
  /** A picture the learner steps through, following one question from start to finish. */
  z.strictObject({
    type: z.literal("journey"),
    title: text,
    intro: text,
    question: text,
    stops: z.array(Stop).min(2),
    /** Shown at the end, under the picture of where the time went. */
    after: text,
  }),
  /** "Try a change": the engine works out the number for each choice. */
  z.strictObject({
    type: z.literal("compare"),
    title: text,
    intro: text,
    metric: z.enum(["avg", "cost", "err"]),
    label: text,
    traffic: z.strictObject({
      monthlyRequests: z.number().positive(),
      peakRps: z.number().positive(),
    }),
    base: Choice,
    options: z.array(Choice).min(2),
    /** Shown once every choice has been tried. */
    after: text,
  }),
  /** The same question answered twice, depending on what the model is given. */
  z.strictObject({
    type: z.literal("answers"),
    title: text,
    intro: text,
    question: text,
    versions: z
      .array(
        z.strictObject({
          label: text,
          sees: text,
          answer: text,
          good: z.boolean(),
          verdict: text,
          text,
        }),
      )
      .min(2),
    after: text,
  }),
  z.strictObject({
    type: z.literal("words"),
    title: text,
    words: z.array(z.strictObject({ word: text, means: text })).min(1),
  }),
  /** "Put these in order": `steps` are written in the right order and shown alphabetically. */
  z
    .strictObject({
      type: z.literal("order"),
      title: text,
      intro: text,
      steps: z.array(text).min(3),
    })
    .refine((o) => [...o.steps].sort().join() !== o.steps.join(), {
      path: ["steps"],
      message: "the right order is also alphabetical, so the exercise would show its own answer",
    }),
]);
export type LessonBlock = z.infer<typeof LessonBlock>;

export const Question = z
  .strictObject({
    question: text,
    options: z
      .array(z.strictObject({ text, correct: z.boolean().default(false), why: text }))
      .min(2),
  })
  .refine((q) => q.options.filter((o) => o.correct).length === 1, {
    path: ["options"],
    message: "mark exactly one option as correct",
  });
export type Question = z.infer<typeof Question>;

/** A short lesson: one idea, something to try, a quick check, then the next step. */
export const Lesson = z
  .strictObject({
    $schema: z.string().optional(),
    id: Id,
    level: LevelId,
    /** Position within its level. */
    order: z.int().positive(),
    title: text,
    minutes: z.int().positive(),
    summary: text,
    learn: z.array(text).min(1),
    blocks: z.array(LessonBlock).min(1),
    check: z.array(Question).min(1),
    /** What to remember. */
    recap: z.array(text).min(1),
    /** The problem that practises this lesson; it follows the lesson on the learning path. */
    problem: Id.optional(),
  })
  .superRefine((l, ctx) => {
    l.blocks.forEach((b, i) => {
      if (b.type !== "compare") return;
      if (!l.problem) {
        ctx.addIssue({
          code: "custom",
          path: ["blocks", i],
          message: "a compare block needs the lesson to name its problem",
        });
      }
      [b.base, ...b.options].forEach((c) => {
        if ((c.model === "mix") !== c.parts.includes("router")) {
          ctx.addIssue({
            code: "custom",
            path: ["blocks", i],
            message: `"${c.label}": use model "mix" together with a router, and only then`,
          });
        }
      });
    });
  });
export type Lesson = z.infer<typeof Lesson>;
