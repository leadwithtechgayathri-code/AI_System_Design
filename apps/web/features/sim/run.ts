import type { Design, Flag } from "@lab/content";
import {
  analyze,
  Context,
  createRng,
  nextHint,
  score,
  type Hint,
  type Review,
  runLog,
  stressTest,
  targets,
  trip,
  type LogLine,
  type Metrics,
  type ScenarioId,
  type Sim,
  type StressResult,
  type TargetResult,
  type Trip,
} from "@lab/sim-engine";

export type RunRequest = { design: Design; scenario: ScenarioId; seed: number };

export type RunResponse =
  | { ok: false; message: string }
  | {
      ok: true;
      scenario: ScenarioId;
      metrics: Metrics;
      /** Normal-scenario targets and log (stress tests show these too, as in the prototype). */
      targets: TargetResult[];
      log: LogLine[];
      stress?: StressResult;
      onPath: string[];
      vectorId?: string;
      flags: Record<Flag, boolean>;
      /** Every animated request, in spawn order. */
      trips: Trip[];
    };

/** How many requests the animation sends in a scenario. */
export function tripCount(sim: Sim, scenario: ScenarioId): number {
  const a = sim.catalogue.animation;
  const gap = scenario === "spike" ? a.spawnEverySpikeMs : a.spawnEveryMs;
  return Math.floor(a.runForMs / gap) + 1;
}

/** Everything one press of Run (or a stress test) needs, worked out off the main thread. */
export function simulateRun(sim: Sim, { design, scenario, seed }: RunRequest): RunResponse {
  const analysis = analyze(design);
  if (!analysis.valid) return { ok: false, message: analysis.message! };
  const ctx = new Context(sim, analysis);
  const rng = createRng(seed);
  return {
    ok: true,
    scenario,
    metrics: ctx.metrics(scenario),
    targets: targets(ctx),
    log: runLog(ctx),
    ...(scenario !== "normal" && { stress: stressTest(ctx, scenario) }),
    onPath: [...analysis.onPath],
    vectorId: analysis.vectorId,
    flags: { ...analysis.flags },
    trips: Array.from({ length: tripCount(sim, scenario) }, () => trip(ctx, scenario, rng)),
  };
}

/** The next hint for a design, or null once the limit is reached. */
export function hintFor(sim: Sim, design: Design, given: string[]): Hint | null {
  return nextHint(new Context(sim, analyze(design)), given);
}

/** The design review, or null for a design that cannot run. */
export function reviewFor(sim: Sim, design: Design, notes: string): Review | null {
  const analysis = analyze(design);
  return analysis.valid ? score(new Context(sim, analysis, notes)) : null;
}
