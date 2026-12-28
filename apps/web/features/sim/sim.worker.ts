/// <reference lib="webworker" />
import type { Catalogue, Problem } from "@lab/content";
import { simulateRun, type RunRequest, type RunResponse } from "./run";

export type WorkerIn =
  | { type: "init"; catalogue: Catalogue; problem: Problem }
  | ({ type: "run"; id: number } & RunRequest);
export type WorkerOut = { id: number; result: RunResponse };

let sim: { catalogue: Catalogue; problem: Problem } | null = null;

self.onmessage = (e: MessageEvent<WorkerIn>) => {
  const msg = e.data;
  if (msg.type === "init") {
    sim = { catalogue: msg.catalogue, problem: msg.problem };
    return;
  }
  const result: RunResponse = sim
    ? simulateRun(sim, msg)
    : { ok: false, message: "The simulation is still starting. Try again in a moment." };
  (self as unknown as Worker).postMessage({ id: msg.id, result } satisfies WorkerOut);
};
