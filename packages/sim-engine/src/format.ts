import { def } from "./catalogue";
import type { Metrics, Sim } from "./types";

export const inr = (v: number) => "₹" + Math.round(v).toLocaleString("en-IN");
export const seconds = (ms: number) => (ms / 1000).toFixed(1) + " s";
export const percent = (share: number) => (share * 100).toFixed(1) + "%";

/** Values for the {placeholders} a problem's messages may use. */
export function placeholders(metrics: Metrics, sim: Sim): Record<string, string> {
  return {
    llmCost: inr(metrics.llm),
    cost: inr(metrics.cost),
    avgSeconds: (metrics.avg / 1000).toFixed(1),
    errPct: (metrics.err * 100).toFixed(1),
    errPctRounded: String(Math.round(metrics.err * 100)),
    loadPct: String(Math.round(Math.min(metrics.rho, 9.99) * 100)),
    cacheHitPct: String(Math.round(def(sim.catalogue, "cache").hitRate * 100)),
    smallSharePct: String(Math.round(def(sim.catalogue, "router").smallShare * 100)),
  };
}

/** Replaces {name} with its value; an unknown name is left as written. */
export function fill(text: string, values: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => values[name] ?? whole);
}
