"use client";

import type { Catalogue, Problem } from "@lab/content";
import type { RunRequest, RunResponse } from "./run";
import type { WorkerIn, WorkerOut } from "./sim.worker";

/** Talks to the simulation worker; one promise per run. */
export class SimClient {
  private readonly worker: Worker;
  private next = 1;
  private readonly waiting = new Map<number, (r: RunResponse) => void>();

  constructor(catalogue: Catalogue, problem: Problem) {
    this.worker = new Worker(new URL("./sim.worker.ts", import.meta.url), { type: "module" });
    this.worker.onmessage = (e: MessageEvent<WorkerOut>) => {
      this.waiting.get(e.data.id)?.(e.data.result);
      this.waiting.delete(e.data.id);
    };
    this.post({ type: "init", catalogue, problem });
  }

  run(request: RunRequest): Promise<RunResponse> {
    const id = this.next++;
    return new Promise((resolve) => {
      this.waiting.set(id, resolve);
      this.post({ type: "run", id, ...request });
    });
  }

  dispose() {
    this.worker.terminate();
  }

  private post(msg: WorkerIn) {
    this.worker.postMessage(msg);
  }
}
