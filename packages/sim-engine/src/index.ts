/**
 * Simulation engine for ProDev_AI System Design Lab.
 * Pure TypeScript: no React, no DOM, no file system. Runs in a Web Worker.
 * Every number comes from the catalogue and problem passed in (see content/).
 */
import type { Design } from "@lab/content";
import { analyze } from "./analyze";
import { Context } from "./context";
import { runLog, targets, type LogLine, type TargetResult } from "./results";
import type { Analysis, Metrics, ScenarioId, Sim } from "./types";

export { analyze, NO_APP, NO_MODEL } from "./analyze";
export { compare, Context } from "./context";
export { fill, inr, percent, placeholders, seconds } from "./format";
export { nextHint, type Hint } from "./hints";
export { model, queueFactor, utilisation } from "./model";
export { runLog, stressTest, targets } from "./results";
export type { LogLine, StressResult, TargetResult } from "./results";
export { between, createRng, type Rng } from "./rng";
export { scenario } from "./scenario";
export { score, type DimensionScore, type ReferenceRow, type Review } from "./score";
export { trip, type Trip, type TripEnd } from "./trip";
export type * from "./types";

export const ENGINE_VERSION = "0.1.0";

export type RunResult =
  | { ok: false; message: string; analysis: Analysis }
  | {
      ok: true;
      analysis: Analysis;
      context: Context;
      metrics: Metrics;
      targets: TargetResult[];
      log: LogLine[];
    };

/** Analyses and models a design in one go: what "Run simulation" needs. */
export function run(sim: Sim, design: Design, id: ScenarioId = "normal", notes = ""): RunResult {
  const analysis = analyze(design);
  if (!analysis.valid) return { ok: false, message: analysis.message!, analysis };
  const context = new Context(sim, analysis, notes);
  const metrics = context.metrics(id);
  return { ok: true, analysis, context, metrics, targets: targets(context), log: runLog(context) };
}
