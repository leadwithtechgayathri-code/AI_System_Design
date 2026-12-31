import { loadContent } from "@lab/content/load";
import { describe, expect, it } from "vitest";
import { simulateRun, tripCount } from "./run";

const content = loadContent();
const problem = content.problems.find((p) => p.id === "returns-policy-bot")!;
const sim = { catalogue: content.catalogue, problem };
const ref = (id: string) => problem.reference.designs.find((d) => d.id === id)!.design;

describe("simulateRun", () => {
  it("reports an invalid design with the engine's reason", () => {
    const r = simulateRun(sim, {
      design: { nodes: [problem.canvas.start.nodes[0]!], edges: [] },
      scenario: "normal",
      seed: 1,
    });
    expect(r).toEqual({ ok: false, message: expect.stringMatching(/never reach a model/) });
  });

  it("returns the starting design's targets, log, path and trips", () => {
    const r = simulateRun(sim, { design: ref("start"), scenario: "normal", seed: 1 });
    if (!r.ok) throw new Error("expected a valid run");
    expect(r.targets.map((t) => t.display)).toEqual(["3.7 s", "₹1,14,000", "High", "0.2%"]);
    expect(r.onPath.sort()).toEqual(["a", "c", "l1"]);
    expect(r.trips).toHaveLength(tripCount(sim, "normal"));
    expect(r.stress).toBeUndefined();
  });

  it("sends more requests in the spike, and includes the stress result", () => {
    const r = simulateRun(sim, { design: ref("start"), scenario: "spike", seed: 1 });
    if (!r.ok) throw new Error("expected a valid run");
    expect(tripCount(sim, "normal")).toBe(15);
    expect(r.trips).toHaveLength(62);
    expect(r.stress).toMatchObject({ id: "spike", survived: false });
    expect(r.targets[0]!.display).toBe("3.7 s");
  });

  it("replays the same trips for the same seed", () => {
    const a = simulateRun(sim, { design: ref("routed"), scenario: "normal", seed: 7 });
    const b = simulateRun(sim, { design: ref("routed"), scenario: "normal", seed: 7 });
    const c = simulateRun(sim, { design: ref("routed"), scenario: "normal", seed: 8 });
    expect(a).toEqual(b);
    expect(a.ok && c.ok && a.trips).not.toEqual(c.ok && c.trips);
  });
});

import { hintFor, reviewFor } from "./run";

describe("hints and review in the worker", () => {
  it("gives the starting design's first hint, then stops at the limit", () => {
    expect(hintFor(sim, ref("start"), [])?.id).toBe("rag");
    expect(hintFor(sim, ref("start"), ["rag", "cache", "router"])).toBeNull();
  });

  it("reviews a valid design and refuses an invalid one", () => {
    expect(reviewFor(sim, ref("start"), "")?.pass).toBe(false);
    expect(reviewFor(sim, { nodes: [problem.canvas.start.nodes[0]!], edges: [] }, "")).toBeNull();
  });
});
