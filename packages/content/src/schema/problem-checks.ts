import type { z } from "zod";
import { walkConditions, type Condition } from "./condition";
import type { PointRule, ProblemShape } from "./problem";

type Path = (string | number)[];
type Ctx = z.core.$RefinementCtx<z.output<typeof ProblemShape>>;

function issue(ctx: Ctx, path: Path, message: string) {
  ctx.addIssue({ code: "custom", path, message });
}

function checkUnique(ctx: Ctx, ids: string[], path: (i: number) => Path, what: string) {
  const seen = new Set<string>();
  ids.forEach((id, i) => {
    if (seen.has(id)) issue(ctx, path(i), `duplicate ${what} id "${id}"`);
    seen.add(id);
  });
}

/** Highest number of points a rule can give. */
function maxPoints(rule: PointRule): number {
  switch (rule.kind) {
    case "fixed":
    case "targetsShare":
      return rule.points;
    case "when":
      return Math.max(rule.points, rule.else);
    case "bands":
      return Math.max(rule.else, ...rule.bands.map((b) => b.points));
  }
}

/** Every condition in a problem, with its path, so references can be checked. */
function conditionsOf(p: z.output<typeof ProblemShape>): [Condition, Path][] {
  const out: [Condition, Path][] = [];
  const add = (c: Condition | undefined, path: Path) => c && out.push([c, path]);
  p.hints.items.forEach((h, i) => add(h.when, ["hints", "items", i, "when"]));
  p.rubric.forEach((d, i) =>
    d.rules.forEach((r, j) => {
      const base: Path = ["rubric", i, "rules", j];
      if (r.kind === "when") add(r.if, [...base, "if"]);
      if (r.kind === "bands") r.bands.forEach((b, k) => add(b.if, [...base, "bands", k, "if"]));
    }),
  );
  p.simulation.stressTests.forEach((s, i) => {
    const base: Path = ["simulation", "stressTests", i];
    add(s.surviveWhen, [...base, "surviveWhen"]);
    s.survived.forEach((m, k) => add(m.if, [...base, "survived", k, "if"]));
    s.failed.forEach((m, k) => add(m.if, [...base, "failed", k, "if"]));
  });
  p.simulation.log.forEach((l, i) => add(l.if, ["simulation", "log", i, "if"]));
  p.reference.rows.forEach((r, i) => {
    if (r.yours !== undefined && r.yours !== true) add(r.yours, ["reference", "rows", i, "yours"]);
  });
  for (const key of ["works", "gaps", "senior", "followUp"] as const) {
    p.debrief[key].forEach((m, i) => add(m.if, ["debrief", key, i, "if"]));
  }
  return out;
}

/** Checks that need the whole problem: unique ids, references, and that scores add up. */
export function checkProblem(p: z.output<typeof ProblemShape>, ctx: Ctx): void {
  const targets = p.requirements.targets;
  checkUnique(
    ctx,
    targets.map((t) => t.id),
    (i) => ["requirements", "targets", i, "id"],
    "target",
  );
  checkUnique(
    ctx,
    p.simulation.stressTests.map((s) => s.id),
    (i) => ["simulation", "stressTests", i, "id"],
    "stress test",
  );
  checkUnique(
    ctx,
    p.rubric.map((d) => d.id),
    (i) => ["rubric", i, "id"],
    "rubric dimension",
  );
  checkUnique(
    ctx,
    p.hints.items.map((h) => h.id),
    (i) => ["hints", "items", i, "id"],
    "hint",
  );
  checkUnique(
    ctx,
    p.reference.designs.map((d) => d.id),
    (i) => ["reference", "designs", i, "id"],
    "reference design",
  );

  targets.forEach((t, i) => {
    if (typeof t.value === "string" && t.op !== "==") {
      issue(
        ctx,
        ["requirements", "targets", i, "op"],
        `a text target ("${t.value}") can only use "=="`,
      );
    }
  });

  p.palette.forEach((entry, i) => {
    if ((entry.kind === "llm") !== (entry.tier !== undefined)) {
      issue(
        ctx,
        ["palette", i, "tier"],
        "give a tier (small or large) for an llm entry, and only for an llm entry",
      );
    }
  });

  const targetIds = new Set(targets.map((t) => t.id));
  const scenarioIds = new Set<string>(["normal", ...p.simulation.stressTests.map((s) => s.id)]);
  for (const [root, rootPath] of conditionsOf(p)) {
    walkConditions(root, (c, sub) => {
      const path = [...rootPath, ...sub];
      if (c.kind === "target" && !targetIds.has(c.target)) {
        issue(
          ctx,
          [...path, "target"],
          `no target with id "${c.target}"; targets are ${[...targetIds].join(", ")}`,
        );
      }
      const scenario = c.kind === "scenario" || c.kind === "metric" ? c.scenario : undefined;
      if (scenario && !scenarioIds.has(scenario)) {
        issue(
          ctx,
          [...path, "scenario"],
          `scenario "${scenario}" is not one of this problem's stress tests`,
        );
      }
      if (c.kind === "scenario" && c.scenario === "normal") {
        issue(
          ctx,
          [...path, "scenario"],
          `"normal" is not a stress test; use a target or metric condition`,
        );
      }
      if (c.kind === "metric" && typeof c.value === "string" && c.op !== "==") {
        issue(ctx, [...path, "op"], `a text value ("${c.value}") can only use "=="`);
      }
    });
  }

  p.rubric.forEach((d, i) => {
    const best = d.rules.reduce((t, r) => t + maxPoints(r), 0);
    if (best > d.max) {
      issue(
        ctx,
        ["rubric", i, "rules"],
        `rules can give ${best} points but "${d.label}" has a maximum of ${d.max}`,
      );
    }
  });

  const rubricMax = p.rubric.reduce((t, d) => t + d.max, 0);
  const total = p.pass.targetsWeight + p.pass.rubricWeight * rubricMax;
  if (Math.abs(total - 100) > 1e-9) {
    issue(
      ctx,
      ["pass"],
      `the score must add up to 100: targetsWeight ${p.pass.targetsWeight} + rubricWeight ${p.pass.rubricWeight} × rubric maximum ${rubricMax} = ${total}`,
    );
  }

  checkGuidedRun(p, ctx);

  if (!p.hints.items.some((h) => h.id === p.hints.fallback)) {
    issue(ctx, ["hints", "fallback"], `no hint with id "${p.hints.fallback}"`);
  }

  if (p.hints.max > p.hints.items.length) {
    issue(
      ctx,
      ["hints", "max"],
      `max is ${p.hints.max} but only ${p.hints.items.length} hints are written`,
    );
  }
}

/** The guided run may only touch components that exist at that point, and ends with a submit. */
function checkGuidedRun(p: z.output<typeof ProblemShape>, ctx: Ctx): void {
  const steps = p.guidedRun?.steps;
  if (!steps) return;
  const known = new Set(p.canvas.start.nodes.map((n) => n.id));
  const scenarios = new Set<string>(["normal", ...p.simulation.stressTests.map((s) => s.id)]);
  steps.forEach((s, i) => {
    const at: Path = ["guidedRun", "steps", i];
    const need = (id: string, key: string) => {
      if (!known.has(id))
        issue(ctx, [...at, key], `no component "${id}" at this point of the guided run`);
    };
    if (s.do === "add") {
      if (known.has(s.as)) issue(ctx, [...at, "as"], `"${s.as}" is already taken`);
      if ((s.kind === "llm") !== (s.tier !== undefined)) {
        issue(ctx, [...at, "tier"], "give a tier (small or large) for an llm, and only for an llm");
      }
      known.add(s.as);
    }
    if (s.do === "connect" || s.do === "disconnect") {
      need(s.from, "from");
      need(s.to, "to");
    }
    if (s.do === "move" || s.do === "setTier") need(s.node, "node");
    if (s.do === "run" && !scenarios.has(s.scenario)) {
      issue(
        ctx,
        [...at, "scenario"],
        `scenario "${s.scenario}" is not one of this problem's stress tests`,
      );
    }
    if (s.do === "submit" && i !== steps.length - 1) issue(ctx, at, "submit must be the last step");
  });
  if (steps.at(-1)?.do !== "submit")
    issue(ctx, ["guidedRun", "steps"], "the guided run must end with a submit step");
}
