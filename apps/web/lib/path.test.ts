import { describe, expect, it } from "vitest";
import { nextProblem } from "./path";

const path = [{ id: "a" }, { id: "b" }, { id: "c" }];
describe("nextProblem", () => {
  it("starts at the beginning", () => expect(nextProblem(path, {})?.id).toBe("a"));
  it("moves on from the current problem", () =>
    expect(nextProblem(path, { a: 1 }, "a")?.id).toBe("b"));
  it("goes back to one that was skipped", () =>
    expect(nextProblem(path, { b: 1, c: 1 }, "c")?.id).toBe("a"));
  it("is empty when all are passed", () =>
    expect(nextProblem(path, { a: 1, b: 1, c: 1 }, "c")).toBeUndefined());
});
