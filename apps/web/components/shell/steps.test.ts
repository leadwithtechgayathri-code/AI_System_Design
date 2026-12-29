import { describe, expect, it } from "vitest";
import { stepState } from "./steps";

describe("stepState", () => {
  it("does not tick a step that was skipped", () => {
    const done = new Set(["brief"] as const);
    expect(stepState("brief", "simulate", done)).toBe("done");
    expect(stepState("design", "simulate", done)).toBe("upcoming");
    expect(stepState("simulate", "simulate", done)).toBe("current");
  });
});
