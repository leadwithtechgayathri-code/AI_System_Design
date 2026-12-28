/// <reference lib="webworker" />
import type { Catalogue, Design, Problem } from "@lab/content";
import { hintFor, reviewFor, simulateRun, type RunRequest } from "./run";

/** Requests the page sends to the simulation worker. */
export type WorkerRequest =
  | ({ type: "run" } & RunRequest)
  | { type: "hint"; design: Design; given: string[] }
  | { type: "review"; design: Design; notes: string };
export type WorkerIn =
  { type: "init"; catalogue: Catalogue; problem: Problem } | ({ id: number } & WorkerRequest);
export type WorkerOut = { id: number; result: unknown };

let sim: { catalogue: Catalogue; problem: Problem } | null = null;

function handle(req: WorkerRequest) {
  if (!sim) throw new Error("The simulation is still starting.");
  if (req.type === "run") return simulateRun(sim, req);
  if (req.type === "hint") return hintFor(sim, req.design, req.given);
  return reviewFor(sim, req.design, req.notes);
}

self.onmessage = (e: MessageEvent<WorkerIn>) => {
  const msg = e.data;
  if (msg.type === "init") {
    sim = { catalogue: msg.catalogue, problem: msg.problem };
    return;
  }
  (self as unknown as Worker).postMessage({ id: msg.id, result: handle(msg) } satisfies WorkerOut);
};
