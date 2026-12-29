import { describe, expect, it } from "vitest";
import { inLearningOrder, nextItem } from "./path";

const path = [{ id: "a" }, { id: "b" }, { id: "c" }];
describe("nextItem", () => {
  it("starts at the beginning", () => expect(nextItem(path, {})?.id).toBe("a"));
  it("moves on from the current problem", () =>
    expect(nextItem(path, { a: 1 }, "a")?.id).toBe("b"));
  it("goes back to one that was skipped", () =>
    expect(nextItem(path, { b: 1, c: 1 }, "c")?.id).toBe("a"));
  it("is empty when all are passed", () =>
    expect(nextItem(path, { a: 1, b: 1, c: 1 }, "c")).toBeUndefined());
});

describe("inLearningOrder", () => {
  it("puts each problem after the lesson that teaches it, then the rest, level by level", () => {
    const lessons = [
      { id: "l2", level: "L1", order: 2, problem: "p2" },
      { id: "l1", level: "L1", order: 1 },
    ];
    const problems = [
      { id: "q", level: "L2", order: 1 },
      { id: "p1", level: "L1", order: 1 },
      { id: "p2", level: "L1", order: 2 },
    ];
    const ids = inLearningOrder(lessons, problems).map((x) => x.id);
    expect(ids).toEqual(["l1", "l2", "p2", "p1", "q"]);
  });
});
