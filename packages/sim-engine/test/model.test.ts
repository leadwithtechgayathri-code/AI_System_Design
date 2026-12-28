import { describe, expect, it } from "vitest";
import { analyze } from "../src/analyze";
import { model, queueFactor } from "../src/model";
import { ctx, design, reference, sim } from "./fixtures";

describe("model", () => {
  it("refuses an invalid design", () => {
    expect(() => model(analyze(design(["c:client", "a:app"], ["c>a"])), sim)).toThrow(
      /invalid design/,
    );
  });

  it("caps the queue factor once the server saturates", () => {
    expect(queueFactor(0.5, sim)).toBe(2);
    expect(queueFactor(0.95, sim)).toBe(20);
  });

  it("without a load balancer the spike overloads the App server", () => {
    const m = ctx(reference("start")).metrics("spike");
    expect(m.rho).toBeCloseTo(4.8);
    expect(m.avg).toBeCloseTo(60 * 20 + 3600);
    expect(m.err).toBeCloseTo(1 - 1 / 4.8);
  });

  it("an outage with no router and no cache fails every request", () => {
    expect(ctx(reference("start")).metrics("outage").err).toBe(1);
  });

  it("an outage with a cache but no router still answers cached questions", () => {
    expect(ctx(reference("rag-cache")).metrics("outage").err).toBeCloseTo(0.65);
  });

  it("an outage with an active router falls back to the small model", () => {
    const m = ctx(reference("routed")).metrics("outage");
    expect(m.split).toEqual({ small: 1, large: 0 });
    expect(m.err).toBe(0.002);
  });

  it("prices a small-model-only design at ₹0.03 a call", () => {
    const m = ctx(design(["c:client", "a:app", "s:llm-small"], ["c>a", "a>s"])).metrics();
    expect(m.llm).toBeCloseTo(450000 * 0.03);
    expect(m.split).toEqual({ small: 1, large: 0 });
  });

  it("adds load balancer and guardrail latency, and counts unconnected components in cost", () => {
    const m = ctx(
      design(
        ["c:client", "b:lb", "a:app", "g:guard", "l:llm-large", "x:mon"],
        ["c>b", "b>a", "a>g", "g>l"],
      ),
    ).metrics();
    expect(m.avg).toBeCloseTo(60 / (1 - 12 / 200) + 5 + 80 + 3600);
    expect(m.infra).toBe(1000 + 1500 + 1500 + 1000);
  });

  it("keeps the same numbers for the injection scenario", () => {
    const c = ctx(reference("start"));
    expect(c.metrics("inject")).toEqual(c.metrics("normal"));
  });
});
