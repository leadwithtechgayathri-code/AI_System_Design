"use client";

import type { Catalogue, Design, Problem } from "@lab/content";
import type { Hint, Review } from "@lab/sim-engine";
import type { RunRequest, RunResponse } from "./run";
import type { WorkerIn, WorkerOut, WorkerRequest } from "./sim.worker";

/** Talks to the simulation worker; one promise per request. */
export class SimClient {
  private readonly worker: Worker;
  private next = 1;
  private readonly waiting = new Map<number, (r: unknown) => void>();

  constructor(catalogue: Catalogue, problem: Problem) {
    this.worker = new Worker(new URL("./sim.worker.ts", import.meta.url), { type: "module" });
    this.worker.onmessage = (e: MessageEvent<WorkerOut>) => {
      this.waiting.get(e.data.id)?.(e.data.result);
      this.waiting.delete(e.data.id);
    };
    this.post({ type: "init", catalogue, problem });
  }

  run(request: RunRequest): Promise<RunResponse> {
    return this.request({ type: "run", ...request }) as Promise<RunResponse>;
  }

  hint(design: Design, given: string[]): Promise<Hint | null> {
    return this.request({ type: "hint", design, given }) as Promise<Hint | null>;
  }

  review(design: Design, notes: string): Promise<Review | null> {
    return this.request({ type: "review", design, notes }) as Promise<Review | null>;
  }

  dispose() {
    this.worker.terminate();
  }

  private request(req: WorkerRequest): Promise<unknown> {
    const id = this.next++;
    return new Promise((resolve) => {
      this.waiting.set(id, resolve);
      this.post({ id, ...req });
    });
  }

  private post(msg: WorkerIn) {
    this.worker.postMessage(msg);
  }
}
