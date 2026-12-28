import { describe, expect, it } from "vitest";
import { run, score, stressTest, targets } from "../src/index";
import { allProblems, catalogue, ctx, reference } from "./fixtures";

const summary = (id: string, scenario: "normal" | "spike" = "normal") => {
  const m = ctx(reference(id)).metrics(scenario);
  return {
    avg: Number((m.avg / 1000).toFixed(1)),
    cost: Math.round(m.cost),
    hall: m.hall,
    err: m.err,
  };
};

// Written out from the table in docs/SIMULATION_SPEC.md, independently of the problem file.
describe("reference cases from docs/SIMULATION_SPEC.md", () => {
  it("starting design: 3.7 s, ₹1,14,000, High, 0.2%", () => {
    expect(summary("start")).toEqual({ avg: 3.7, cost: 114000, hall: "High", err: 0.002 });
  });

  it("+ vector DB + cache (large only): 2.6 s, ₹95,250, Low, 0.2%", () => {
    expect(summary("rag-cache")).toEqual({ avg: 2.6, cost: 95250, hall: "Low", err: 0.002 });
  });

  it("+ router, small and large LLM: 1.4 s, ₹41,696, Low, 0.2%", () => {
    expect(summary("routed")).toEqual({ avg: 1.4, cost: 41696, hall: "Low", err: 0.002 });
  });

  it("same + load balancer survives the spike with errors under 1%", () => {
    expect(summary("guided-final", "spike").err).toBeLessThan(0.01);
    expect(stressTest(ctx(reference("guided-final")), "spike").survived).toBe(true);
  });

  it("same without load balancer: about 79% errors in the spike", () => {
    expect(Math.round(summary("routed", "spike").err * 100)).toBe(79);
  });

  it("the guided run's final design scores 90", () => {
    const notes =
      "Retrieval grounds answers; the cache and router cut cost; the load balancer survives sale day.";
    const review = score(ctx(reference("guided-final"), notes));
    expect(review.score).toBe(90);
    expect(review.pass).toBe(true);
  });

  it("shows the starting design's targets as the prototype does", () => {
    const shown = targets(ctx(reference("start"))).map((t) => [t.display, t.met]);
    expect(shown).toEqual([
      ["3.7 s", false],
      ["₹1,14,000", false],
      ["High", false],
      ["0.2%", true],
    ]);
  });
});

// The same cases, read from every problem file's reference designs (part 13).
for (const p of allProblems) {
  describe(`reference designs in ${p.id}.json`, () => {
    const s = { catalogue, problem: p };
    for (const ref of p.reference.designs) {
      for (const c of ref.cases) {
        it(`${ref.label} · ${c.scenario}`, () => {
          const result = run(s, ref.design, c.scenario, c.notes);
          expect(result.ok).toBe(true);
          if (!result.ok) return;
          const { metrics, context } = result;
          const e = c.expect;
          if (e.avgSeconds !== undefined)
            expect(Number((metrics.avg / 1000).toFixed(1))).toBe(e.avgSeconds);
          if (e.cost !== undefined) expect(Math.round(metrics.cost)).toBe(e.cost);
          if (e.hall !== undefined) expect(metrics.hall).toBe(e.hall);
          if (e.errPct !== undefined) expect(Number((metrics.err * 100).toFixed(1))).toBe(e.errPct);
          if (e.errBelowPct !== undefined) expect(metrics.err * 100).toBeLessThan(e.errBelowPct);
          if (e.score !== undefined) expect(score(context).score).toBe(e.score);
        });
      }
    }
  });
}
