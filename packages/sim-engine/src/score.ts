import type { PointRule } from "@lab/content";
import type { Context } from "./context";
import { fill, placeholders } from "./format";

export type DimensionScore = { id: string; label: string; max: number; points: number };
export type ReferenceRow = {
  label: string;
  reference: string;
  yours: string;
  included: boolean | null;
};

export type Review = {
  score: number;
  pass: boolean;
  targetsMet: number;
  targetsTotal: number;
  dimensions: DimensionScore[];
  headline: string;
  works: string[];
  gaps: string[];
  senior: string[];
  followUp: string | undefined;
  /** Sample answer to the follow-up question. */
  followUpAnswer: string | undefined;
  reference: ReferenceRow[];
  referenceNote: string;
};

function points(rule: PointRule, ctx: Context, share: number): number {
  switch (rule.kind) {
    case "fixed":
      return rule.points;
    case "targetsShare":
      return rule.points * share;
    case "when":
      return ctx.check(rule.if) ? rule.points : rule.else;
    case "bands":
      return rule.bands.find((b) => ctx.check(b.if))?.points ?? rule.else;
  }
}

/**
 * The design review: final score = targets met share × targetsWeight + rubric × rubricWeight,
 * rounded; pass at passScore. See docs/SIMULATION_SPEC.md, Review score.
 */
export function score(ctx: Context): Review {
  const { problem } = ctx.sim;
  const targetsTotal = problem.requirements.targets.length;
  const targetsMet = ctx.targetsMet();
  const share = targetsMet / targetsTotal;

  const dimensions = problem.rubric.map((d) => ({
    id: d.id,
    label: d.label,
    max: d.max,
    points: d.rules.reduce((t, r) => t + points(r, ctx, share), 0),
  }));
  const rubric = dimensions.reduce((t, d) => t + d.points, 0);
  const total = Math.round(share * problem.pass.targetsWeight + rubric * problem.pass.rubricWeight);
  const pass = total >= problem.pass.passScore;

  const values = placeholders(ctx.metrics(), ctx.sim);
  const texts = (list: { if?: Parameters<Context["holds"]>[0]; text: string }[]) =>
    list.filter((m) => ctx.holds(m.if)).map((m) => fill(m.text, values));
  const { debrief, reference } = problem;
  const works = texts(debrief.works);
  const followUp = debrief.followUp.find((m) => ctx.holds(m.if));

  return {
    score: total,
    pass,
    targetsMet,
    targetsTotal,
    dimensions,
    headline: pass ? debrief.passHeadline : debrief.failHeadline,
    works: works.length ? works : [debrief.worksFallback],
    gaps: texts(debrief.gaps),
    senior: texts(debrief.senior),
    followUp: followUp && fill(followUp.text, values),
    followUpAnswer: followUp?.answer,
    reference: reference.rows.map((r) => {
      if (r.yoursText !== undefined) {
        return { label: r.label, reference: r.reference, yours: r.yoursText, included: null };
      }
      const included = r.yours === true || ctx.check(r.yours!);
      return {
        label: r.label,
        reference: r.reference,
        yours: included ? "✓ Included" : "✕ Missing",
        included,
      };
    }),
    referenceNote: reference.note,
  };
}
