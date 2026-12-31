import type {
  Catalogue,
  Choice,
  ComponentKind,
  Design,
  LessonBlock,
  LlmTier,
  Problem,
} from "@lab/content";
import { inr, percent, run, seconds } from "@lab/sim-engine";

type CompareBlock = Extract<LessonBlock, { type: "compare" }>;

/** How long a component takes, so lessons and simulations always agree. */
export function timeOf(catalogue: Catalogue, kind: ComponentKind, tier: LlmTier = "large"): number {
  const c = catalogue.components.find((x) => x.kind === kind)!;
  if (c.kind === "app") return c.baseLatencyMs;
  if (c.kind === "llm") return c.tiers[tier].latencyMs;
  if (c.kind === "vector") return c.retrievalMs;
  if (c.kind === "cache") return c.lookupMs;
  return "latencyMs" in c ? c.latencyMs : 0;
}

/** The usual path (Users, app server, model) with the choice's extra parts in their places. */
export function designOf({ model, parts }: Pick<Choice, "model" | "parts">): Design {
  const has = (k: ComponentKind) => (parts as ComponentKind[]).includes(k);
  const chain: ComponentKind[] = [
    "client",
    ...(has("lb") ? (["lb"] as const) : []),
    ...(has("guard") ? (["guard"] as const) : []),
    "app",
    ...(has("cache") ? (["cache"] as const) : []),
    ...(has("router") ? (["router"] as const) : []),
  ];
  const tiers: LlmTier[] = model === "mix" ? ["small", "large"] : [model];
  const side = (["vector", "mon"] as const).filter(has);
  const at = { x: 0, y: 0 };
  return {
    nodes: [
      ...[...chain, ...side].map((kind) => ({ id: kind, kind, ...at })),
      ...tiers.map((tier) => ({ id: tier, kind: "llm" as const, tier, ...at })),
    ],
    edges: [
      ...chain.slice(1).map((k, i): [string, string] => [chain[i]!, k]),
      ...tiers.map((t): [string, string] => [chain.at(-1)!, t]),
      ...side.map((k): [string, string] => ["app", k]),
    ],
  };
}

const FORMAT = { avg: seconds, cost: inr, err: percent };

/** One bar of a "try a change" activity, worked out by the simulation engine. */
export function measure(
  catalogue: Catalogue,
  problem: Problem,
  block: Pick<CompareBlock, "metric" | "traffic">,
  choice: Choice,
): { value: number; display: string } {
  const traffic = {
    ...problem.requirements.traffic,
    ...block.traffic,
    peakRps: choice.peakRps ?? block.traffic.peakRps,
  };
  const sim = {
    catalogue,
    problem: { ...problem, requirements: { ...problem.requirements, traffic } },
  };
  const result = run(sim, designOf(choice));
  if (!result.ok) throw new Error(`Lesson choice "${choice.label}": ${result.message}`);
  const value = result.metrics[block.metric];
  return { value, display: FORMAT[block.metric](value) };
}
