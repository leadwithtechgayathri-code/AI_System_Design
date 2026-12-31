import { loadContent } from "@lab/content/load";
import { describe, expect, it } from "vitest";
import { simulateRun } from "./run";
import { nodeStatuses } from "./status";

const content = loadContent();
const problem = content.problems.find((p) => p.id === "returns-policy-bot")!;
const sim = { catalogue: content.catalogue, problem };
const ref = (id: string) => problem.reference.designs.find((d) => d.id === id)!.design;
const statuses = (id: string, scenario: "normal" | "spike" | "outage") => {
  const r = simulateRun(sim, { design: ref(id), scenario, seed: 1 });
  if (!r.ok) throw new Error("expected a valid run");
  return Object.fromEntries(nodeStatuses(r, ref(id)));
};

describe("nodeStatuses", () => {
  it("shows the App server's load and greens everything on the path", () => {
    expect(statuses("start", "normal")).toEqual({
      c: { tone: "ok" },
      a: { tone: "ok", text: "48% load", warn: false, heat: false },
      l1: { tone: "ok" },
    });
  });

  it("marks an overloaded App server in the spike", () => {
    expect(statuses("start", "spike").a).toEqual({
      tone: "down",
      text: "480% load, overloaded",
      warn: true,
      heat: true,
    });
  });

  it("warns when the App server runs hot", () => {
    const hot = {
      ...problem,
      requirements: {
        ...problem.requirements,
        traffic: { ...problem.requirements.traffic, peakRps: 22 },
      },
    };
    const r = simulateRun(
      { ...sim, problem: hot },
      { design: ref("start"), scenario: "normal", seed: 1 },
    );
    expect(r.ok && nodeStatuses(r, ref("start")).get("a")).toEqual({
      tone: "hot",
      text: "88% load",
      warn: true,
      heat: false,
    });
  });

  it("shows the large model down in an outage; with a router only the large one is down", () => {
    expect(statuses("start", "outage").l1).toEqual({
      tone: "down",
      text: "Provider down",
      warn: true,
    });
    const routed = statuses("routed", "outage");
    expect([routed.l1?.tone, routed.s1?.tone]).toEqual(["down", "ok"]);
  });

  it("greens the vector DB used for retrieval, which is not on the path itself", () => {
    expect(statuses("rag-cache", "normal").v).toEqual({ tone: "ok" });
  });

  it("leaves components off the path alone", () => {
    const d = {
      ...ref("start"),
      nodes: [...ref("start").nodes, { id: "m", kind: "mon" as const, x: 0, y: 0 }],
    };
    const r = simulateRun(sim, { design: d, scenario: "normal", seed: 1 });
    expect(r.ok && nodeStatuses(r, d).has("m")).toBe(false);
  });
});
