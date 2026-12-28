import { def } from "./catalogue";
import { scenario } from "./scenario";
import type { Analysis, Metrics, ScenarioId, Sim, Split } from "./types";

/** Queue factor for a utilisation: 1 / (1 − ρ), capped once the server saturates. */
export function queueFactor(rho: number, sim: Sim): number {
  const { queueSaturation, queueCap } = sim.catalogue.simulation;
  return rho < queueSaturation ? 1 / (1 - rho) : queueCap;
}

/** App server utilisation in a scenario. */
export function utilisation(analysis: Analysis, sim: Sim, id: ScenarioId): number {
  const { catalogue, problem } = sim;
  const load = problem.requirements.traffic.peakRps * scenario(problem, id).trafficMultiplier;
  const lb = def(catalogue, "lb");
  const capacity =
    def(catalogue, "app").capacityRps * (analysis.flags.lb ? lb.capacityMultiplier : 1);
  return load / capacity;
}

/**
 * Monthly cost, average response time, errors and hallucination risk for a design
 * in one scenario. See docs/SIMULATION_SPEC.md, model(analysis, scenario).
 */
export function model(analysis: Analysis, sim: Sim, id: ScenarioId = "normal"): Metrics {
  if (!analysis.valid) throw new Error(`Cannot model an invalid design: ${analysis.message}`);
  const { catalogue, problem } = sim;
  const { flags } = analysis;
  const params = scenario(problem, id);
  const app = def(catalogue, "app");
  const cache = def(catalogue, "cache");
  const vector = def(catalogue, "vector");
  const router = def(catalogue, "router");
  const { small, large } = def(catalogue, "llm").tiers;

  const split: Split =
    analysis.model === "mix"
      ? { small: router.smallShare, large: 1 - router.smallShare }
      : analysis.model === "large"
        ? { small: 0, large: 1 }
        : { small: 1, large: 0 };
  const served: Split =
    params.largeProviderDown && flags.routerActive ? { small: 1, large: 0 } : split;
  const missShare = 1 - cache.hitRate;
  const callShare = flags.cache ? missShare : 1;

  const llm =
    problem.requirements.traffic.monthlyRequests *
    callShare *
    (split.small * small.costPerCall + split.large * large.costPerCall) *
    (flags.rag ? vector.tokenMultiplier : 1);
  const infra = analysis.design.nodes.reduce(
    (total, n) => total + catalogue.components.find((c) => c.kind === n.kind)!.monthlyCost,
    0,
  );

  const rho = utilisation(analysis, sim, id);
  const miss =
    served.small * small.latencyMs +
    served.large * large.latencyMs +
    (flags.rag ? vector.retrievalMs : 0) +
    (flags.routerActive ? router.latencyMs : 0);
  const avg =
    app.baseLatencyMs * queueFactor(rho, sim) +
    (flags.lb ? def(catalogue, "lb").latencyMs : 0) +
    (flags.guard ? def(catalogue, "guard").latencyMs : 0) +
    (flags.cache ? cache.lookupMs + missShare * miss : miss);

  let err = rho > 1 ? 1 - 1 / rho : catalogue.simulation.baseErrorRate;
  if (params.largeProviderDown && !flags.routerActive)
    err = Math.max(err, flags.cache ? missShare : 1);

  return {
    avg,
    cost: llm + infra,
    llm,
    infra,
    err,
    hall: flags.rag ? "Low" : "High",
    rho,
    split: served,
  };
}
