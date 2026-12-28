import type { Problem } from "@lab/content";
import type { ScenarioId } from "./types";

export type ScenarioParams = {
  id: ScenarioId;
  trafficMultiplier: number;
  largeProviderDown: boolean;
  maliciousShare: number;
};

const NORMAL: Omit<ScenarioParams, "id"> = {
  trafficMultiplier: 1,
  largeProviderDown: false,
  maliciousShare: 0,
};

/** Scenario settings from the problem's stress tests; "normal" (or one not listed) changes nothing. */
export function scenario(problem: Problem, id: ScenarioId): ScenarioParams {
  const test = problem.simulation.stressTests.find((s) => s.id === id);
  return test
    ? {
        id,
        trafficMultiplier: test.trafficMultiplier,
        largeProviderDown: test.largeProviderDown,
        maliciousShare: test.maliciousShare,
      }
    : { id, ...NORMAL };
}
