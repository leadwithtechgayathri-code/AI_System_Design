import type { Design } from "@lab/content";
import type { RunResponse } from "./run";

export type NodeStatus = {
  tone: "ok" | "hot" | "down";
  text?: string;
  warn?: boolean;
  heat?: boolean;
};
type OkRun = Extract<RunResponse, { ok: true }>;

/**
 * How each component looks after a run, as in the prototype's markStates(): the App server's
 * load, a model whose provider is down, and a green border on everything requests pass through.
 */
export function nodeStatuses(run: OkRun, design: Design): Map<string, NodeStatus> {
  const onPath = new Set(run.onPath);
  const out = new Map<string, NodeStatus>();
  const { rho } = run.metrics;
  const load = `${Math.round(Math.min(rho, 9.99) * 100)}% load`;
  for (const n of design.nodes) {
    if (n.kind === "app" && onPath.has(n.id)) {
      const tone = rho > 1 ? "down" : rho > 0.85 ? "hot" : "ok";
      out.set(n.id, {
        tone,
        text: tone === "down" ? `${load}, overloaded` : load,
        warn: tone !== "ok",
        heat: tone === "down",
      });
    } else if (n.kind === "llm" && onPath.has(n.id)) {
      const down = run.scenario === "outage" && (n.tier === "large" || !run.flags.routerActive);
      out.set(n.id, down ? { tone: "down", text: "Provider down", warn: true } : { tone: "ok" });
    } else if (onPath.has(n.id) || n.id === run.vectorId) {
      out.set(n.id, { tone: "ok" });
    }
  }
  return out;
}
