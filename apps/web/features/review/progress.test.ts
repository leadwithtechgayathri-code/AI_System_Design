import { describe, expect, it } from "vitest";
import { sessionProgress } from "./progress";

describe("sessionProgress", () => {
  it("counts each problem once, within its level, and notifies listeners", () => {
    let calls = 0;
    const off = sessionProgress.subscribe(() => calls++);
    const v = sessionProgress.version();
    sessionProgress.record("a", "L2");
    sessionProgress.record("a", "L2");
    sessionProgress.record("b", "L1");
    expect([
      sessionProgress.passedIn("L2"),
      sessionProgress.passedIn("L1"),
      sessionProgress.passedIn("L3"),
    ]).toEqual([1, 1, 0]);
    expect(sessionProgress.version()).toBe(v + 2);
    expect(calls).toBe(2);
    off();
  });
});
