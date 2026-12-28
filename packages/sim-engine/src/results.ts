import type { Target } from "@lab/content";
import { compare, type Context } from "./context";
import { fill, inr, percent, placeholders, seconds } from "./format";
import type { MetricValue, ScenarioId } from "./types";

export type TargetResult = {
  id: string;
  label: string;
  targetText: string;
  value: MetricValue;
  display: string;
  met: boolean;
  /** Bar fill and target marker, 0–1. */
  fill: number;
  marker: number;
};

function display(format: Target["format"], v: MetricValue): string {
  if (format === "seconds") return seconds(Number(v));
  if (format === "inr") return inr(Number(v));
  if (format === "percent") return percent(Number(v));
  return String(v);
}

function bar(t: Target, v: MetricValue): { fill: number; marker: number } {
  if (t.bar.kind === "levels") return { fill: t.bar.levels[String(v)] ?? 0, marker: t.bar.marker };
  return {
    fill: Math.min(1, Number(v) / t.bar.max + t.bar.offset),
    marker: t.bar.marker ?? Number(t.value) / t.bar.max,
  };
}

/** Each target with its value, whether it is met, and how to draw it. */
export function targets(ctx: Context): TargetResult[] {
  const m = ctx.metrics();
  return ctx.sim.problem.requirements.targets.map((t) => {
    const value = m[t.metric];
    return {
      id: t.id,
      label: t.label,
      targetText: t.targetText,
      value,
      display: display(t.format, value),
      met: compare(value, t.op, t.value),
      ...bar(t, value),
    };
  });
}

export type StressResult = { id: ScenarioId; label: string; survived: boolean; message: string };

/** Runs one stress test: survived or failed, with the problem's explanation. */
export function stressTest(ctx: Context, id: ScenarioId): StressResult {
  const test = ctx.sim.problem.simulation.stressTests.find((s) => s.id === id);
  if (!test) throw new Error(`No stress test "${id}"`);
  const survived = ctx.survived(id);
  const values = placeholders(ctx.metrics(id), ctx.sim);
  const messages = survived ? test.survived : test.failed;
  const message = messages.find((m) => ctx.holds(m.if)) ?? messages[messages.length - 1]!;
  return { id, label: test.label, survived, message: fill(message.text, values) };
}

export type LogLine = { tone: "ok" | "no" | "info"; text: string };

/** The run log, always for the normal scenario (as in the prototype, also after a stress test). */
export function runLog(ctx: Context): LogLine[] {
  const values = placeholders(ctx.metrics(), ctx.sim);
  return ctx.sim.problem.simulation.log
    .filter((line) => ctx.holds(line.if))
    .map((line) => ({ tone: line.tone, text: fill(line.text, values) }));
}
