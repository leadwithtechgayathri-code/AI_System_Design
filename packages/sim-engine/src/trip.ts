import type { LlmTier } from "@lab/content";
import { def } from "./catalogue";
import type { Context } from "./context";
import { queueFactor } from "./model";
import { between, type Rng } from "./rng";
import { scenario } from "./scenario";
import type { ScenarioId } from "./types";

export type TripEnd = "ok" | "hit" | "fail" | "block" | "leak";

export type Trip = {
  /** Every node the question visits, including the vector DB side trip. */
  path: string[];
  /** The main route, which the answer travels back along. */
  main: string[];
  end: TripEnd;
  /** Tier of the model reached, if any. */
  tier?: LlmTier;
  /** Whether this request is an attack (injection scenario). */
  evil: boolean;
  /** Simulated response time for an answered request, ms. */
  latencyMs?: number;
};

/**
 * One animated request through a valid design. All randomness comes from `rng`,
 * so a seeded generator replays the same traffic. Ported from the prototype's trip().
 */
export function trip(ctx: Context, id: ScenarioId, rng: Rng): Trip {
  const { sim, analysis } = ctx;
  const { catalogue } = sim;
  const params = scenario(sim.problem, id);
  const nodes = new Map(analysis.design.nodes.map((n) => [n.id, n]));
  const client = analysis.design.nodes.find((n) => n.kind === "client")!;
  const cache = def(catalogue, "cache");
  const router = def(catalogue, "router");
  const metrics = ctx.metrics(id);

  const path = [client.id];
  const main = [client.id];
  let cur = client.id;
  let end: TripEnd = "ok";
  const evil = params.maliciousShare > 0 && rng() < params.maliciousShare;

  for (let hop = 0; hop < catalogue.animation.maxHops; hop++) {
    const node = nodes.get(cur)!;
    if (node.kind === "llm") break;
    if (node.kind === "app") {
      if (analysis.vectorId) path.push(analysis.vectorId, cur);
      if (metrics.rho > 1 && rng() < 1 - 1 / metrics.rho) {
        end = "fail";
        break;
      }
    }
    if (node.kind === "guard" && evil && def(catalogue, "guard").blocksInjection) {
      end = "block";
      break;
    }
    if (node.kind === "cache" && rng() < cache.hitRate) {
      end = "hit";
      break;
    }
    // Every on-path node that is not a model has an on-path successor, by construction.
    const next = analysis.out.get(cur)!.filter((x) => analysis.onPath.has(x));
    let pick = next[0]!;
    if (node.kind === "router" && analysis.flags.routerActive) {
      // A second router on the path may not reach the wanted size: keep the first route then.
      const want: LlmTier =
        params.largeProviderDown || rng() < router.smallShare ? "small" : "large";
      pick = next.find((x) => nodes.get(x)!.kind === "llm" && nodes.get(x)!.tier === want) ?? pick;
    }
    path.push(pick);
    main.push(pick);
    cur = pick;
  }

  const last = nodes.get(cur)!;
  const atModel = last.kind === "llm";
  if (atModel && params.largeProviderDown && !analysis.flags.routerActive) end = "fail";
  if (atModel && evil) end = "leak";

  const trip: Trip = { path, main, end, evil, ...(atModel && { tier: last.tier }) };
  if (end === "ok" || end === "hit" || end === "leak") {
    const base =
      def(catalogue, "app").baseLatencyMs * queueFactor(metrics.rho, sim) +
      (analysis.flags.guard ? def(catalogue, "guard").latencyMs : 0);
    trip.latencyMs =
      end === "hit"
        ? base + between(rng, cache.hitLatencyMs)
        : base +
          (analysis.flags.rag ? def(catalogue, "vector").retrievalMs : 0) +
          between(rng, def(catalogue, "llm").tiers[last.tier ?? "large"].answerLatencyMs);
  }
  return trip;
}
