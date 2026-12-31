import { loadContent } from "@lab/content/load";
import { describe, expect, it } from "vitest";
import { measure, timeOf } from "./lesson-sim";

const { catalogue, lessons, problems } = loadContent();

/** The numbers a lesson's "try a change" activity shows, in order. */
function shown(id: string): string[] {
  const lesson = lessons.find((l) => l.id === id)!;
  const problem = problems.find((p) => p.id === lesson.problem)!;
  return lesson.blocks.flatMap((b) =>
    b.type === "compare"
      ? [b.base, ...b.options].map((c) => measure(catalogue, problem, b, c).display)
      : [],
  );
}

describe("lesson activities use the engine's numbers, and the text matches them", () => {
  it("where the time goes: more servers change nothing, a cache helps, a small model helps most", () => {
    expect(shown("where-the-time-goes")).toEqual(["3.7 s", "3.7 s", "2.4 s", "1.2 s"]);
  });
  it("what each answer costs: cache, small and router each cut the bill", () => {
    expect(shown("what-each-answer-costs")).toEqual(["₹26,500", "₹19,750", "₹4,500", "₹11,600"]);
  });
  it("when everyone arrives: over half fail at 60 a second until there is a load balancer", () => {
    expect(shown("when-everyone-arrives-at-once")).toEqual(["0.2%", "0.2%", "58.3%", "0.2%"]);
  });
});

it("times come from the component catalogue", () => {
  const kinds = ["app", "vector", "cache", "lb", "client"] as const;
  expect(kinds.map((k) => timeOf(catalogue, k))).toEqual([60, 150, 15, 5, 0]);
  expect(timeOf(catalogue, "llm", "small")).toBe(1100);
});
