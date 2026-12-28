import type { Condition, ScenarioId } from "@lab/content";
import { model } from "./model";
import type { Analysis, Metrics, MetricValue, Sim } from "./types";

type Op = "<" | "<=" | ">" | ">=" | "==";

/** Compares a metric with a value; "==" works for text, the others for numbers. */
export function compare(actual: MetricValue, op: Op, expected: number | string): boolean {
  if (op === "==") return actual === expected;
  const a = Number(actual);
  const b = Number(expected);
  if (op === "<") return a < b;
  if (op === "<=") return a <= b;
  if (op === ">") return a > b;
  return a >= b;
}

/** Everything a condition can ask about one design, worked out on demand and remembered. */
export class Context {
  private readonly metricsCache = new Map<ScenarioId, Metrics>();
  private readonly survivedCache = new Map<ScenarioId, boolean>();
  private readonly checking = new Set<ScenarioId>();

  constructor(
    readonly sim: Sim,
    readonly analysis: Analysis,
    readonly notes = "",
  ) {}

  metrics(id: ScenarioId = "normal"): Metrics {
    let m = this.metricsCache.get(id);
    if (!m) {
      m = model(this.analysis, this.sim, id);
      this.metricsCache.set(id, m);
    }
    return m;
  }

  targetMet(targetId: string): boolean {
    const t = this.sim.problem.requirements.targets.find((x) => x.id === targetId);
    if (!t) throw new Error(`No target "${targetId}"`);
    return compare(this.metrics()[t.metric], t.op, t.value);
  }

  targetsMet(): number {
    return this.sim.problem.requirements.targets.filter((t) => this.targetMet(t.id)).length;
  }

  survived(id: ScenarioId): boolean {
    const known = this.survivedCache.get(id);
    if (known !== undefined) return known;
    const test = this.sim.problem.simulation.stressTests.find((s) => s.id === id);
    if (!test) throw new Error(`No stress test "${id}"`);
    if (this.checking.has(id)) throw new Error(`Stress test "${id}" depends on itself`);
    this.checking.add(id);
    try {
      const result = this.check(test.surviveWhen);
      this.survivedCache.set(id, result);
      return result;
    } finally {
      this.checking.delete(id);
    }
  }

  /** Evaluates a condition from the problem file. */
  check(c: Condition): boolean {
    switch (c.kind) {
      case "flag":
        return this.analysis.flags[c.flag] === (c.is ?? true);
      case "model":
        return this.analysis.model === c.is;
      case "target":
        return this.targetMet(c.target) === (c.met ?? true);
      case "scenario":
        return this.survived(c.scenario) === (c.survived ?? true);
      case "metric":
        return compare(this.metrics(c.scenario)[c.metric], c.op, c.value);
      case "notes":
        return this.notes.trim().length >= c.minLength;
      case "all":
        return c.of.every((x) => this.check(x));
      case "any":
        return c.of.some((x) => this.check(x));
      case "not":
        return !this.check(c.of);
    }
  }

  /** Whether an optional condition holds; no condition always holds. */
  holds(c: Condition | undefined): boolean {
    return c === undefined || this.check(c);
  }
}
