import type { Condition } from "@lab/content";
import { describe, expect, it } from "vitest";
import { compare } from "../src/context";
import { ctx, reference, withProblem } from "./fixtures";

describe("compare", () => {
  it.each([
    [1, "<", 2, true],
    [2, "<", 2, false],
    [2, "<=", 2, true],
    [3, ">", 2, true],
    [2, ">", 2, false],
    [2, ">=", 2, true],
    [1, ">=", 2, false],
    ["Low", "==", "Low", true],
    ["High", "==", "Low", false],
  ] as const)("%s %s %s is %s", (a, op, b, expected) => {
    expect(compare(a, op, b)).toBe(expected);
  });
});

describe("conditions", () => {
  const c = ctx(reference("routed"), "  short note  ");
  const check = (cond: Condition) => c.check(cond);

  it("flags, with is: false", () => {
    expect(check({ kind: "flag", flag: "rag" })).toBe(true);
    expect(check({ kind: "flag", flag: "lb", is: false })).toBe(true);
  });

  it("model mix", () => {
    expect(check({ kind: "model", is: "mix" })).toBe(true);
  });

  it("targets met and missed", () => {
    expect(check({ kind: "target", target: "avg" })).toBe(true);
    expect(check({ kind: "target", target: "avg", met: false })).toBe(false);
  });

  it("stress tests survived or not", () => {
    expect(check({ kind: "scenario", scenario: "spike" })).toBe(false);
    expect(check({ kind: "scenario", scenario: "outage", survived: true })).toBe(true);
    expect(check({ kind: "scenario", scenario: "inject", survived: false })).toBe(true);
  });

  it("metrics in a named scenario", () => {
    expect(check({ kind: "metric", metric: "err", op: ">", value: 0.5, scenario: "spike" })).toBe(
      true,
    );
    expect(check({ kind: "metric", metric: "hall", op: "==", value: "Low" })).toBe(true);
  });

  it("notes length counts trimmed text", () => {
    expect(check({ kind: "notes", minLength: 10 })).toBe(true);
    expect(check({ kind: "notes", minLength: 11 })).toBe(false);
  });

  it("all, any and not", () => {
    const yes: Condition = { kind: "flag", flag: "cache" };
    const no: Condition = { kind: "flag", flag: "guard" };
    expect(check({ kind: "all", of: [yes, no] })).toBe(false);
    expect(check({ kind: "any", of: [no, yes] })).toBe(true);
    expect(check({ kind: "not", of: no })).toBe(true);
  });

  it("remembers metrics and stress results", () => {
    expect(c.metrics("spike")).toBe(c.metrics("spike"));
    expect(c.survived("spike")).toBe(c.survived("spike"));
  });

  it("reports unknown targets and stress tests", () => {
    expect(() => c.targetMet("speed")).toThrow(/No target "speed"/);
    const noSpike = withProblem((p) => {
      p.simulation.stressTests = p.simulation.stressTests.filter((s) => s.id !== "spike");
    });
    expect(() => ctx(reference("routed"), "", noSpike).survived("spike")).toThrow(
      /No stress test "spike"/,
    );
  });

  it("refuses a stress test that depends on itself", () => {
    const loop = withProblem((p) => {
      p.simulation.stressTests[0]!.surviveWhen = { kind: "scenario", scenario: "spike" };
    });
    expect(() => ctx(reference("routed"), "", loop).survived("spike")).toThrow(/depends on itself/);
  });
});
