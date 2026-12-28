import type { Catalogue, Design, Flag, Metric, Problem, ScenarioId } from "@lab/content";

/** What the engine needs: the catalogue of components and the problem being solved. */
export type Sim = { catalogue: Catalogue; problem: Problem };

export type ModelMix = "mix" | "large" | "small";

export type Analysis = {
  valid: boolean;
  /** Why the design cannot run, when it is invalid. */
  message?: string;
  design: Design;
  /** Nodes on some path from Users to an LLM. */
  onPath: ReadonlySet<string>;
  out: ReadonlyMap<string, readonly string[]>;
  flags: Readonly<Record<Flag, boolean>>;
  model: ModelMix;
  /** The vector DB that serves retrieval, if any. */
  vectorId?: string;
};

export type Split = { small: number; large: number };

export type Metrics = {
  /** Average response time, ms. */
  avg: number;
  /** Monthly cost, ₹: llm + infra. */
  cost: number;
  llm: number;
  infra: number;
  /** Error rate, 0–1. */
  err: number;
  hall: "Low" | "High";
  /** App server utilisation. */
  rho: number;
  /** Share of requests answered by each model size in this scenario. */
  split: Split;
};

export type MetricValue = Metrics[Metric];
export type { ScenarioId };
