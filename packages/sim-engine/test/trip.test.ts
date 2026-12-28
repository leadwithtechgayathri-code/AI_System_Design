import { describe, expect, it } from "vitest";
import { between, createRng, type Rng } from "../src/rng";
import { trip, type Trip } from "../src/trip";
import type { ScenarioId } from "../src/types";
import { ctx, design, reference, withCatalogue } from "./fixtures";

const many = (
  d: ReturnType<typeof reference>,
  id: ScenarioId,
  n = 10000,
  seed = 7,
  c = ctx(d),
): Trip[] => {
  const rng = createRng(seed);
  return Array.from({ length: n }, () => trip(c, id, rng));
};
const share = (trips: Trip[], test: (t: Trip) => boolean) =>
  trips.filter(test).length / trips.length;
/** A generator that replays fixed values, for exact paths. */
const fixed = (...values: number[]): Rng => {
  let i = 0;
  return () => values[i++ % values.length]!;
};

describe("createRng", () => {
  it("repeats for the same seed and differs between seeds", () => {
    const a = createRng(42);
    const b = createRng(42);
    const seqA = Array.from({ length: 5 }, a);
    expect(Array.from({ length: 5 }, b)).toEqual(seqA);
    expect(Array.from({ length: 5 }, createRng(43))).not.toEqual(seqA);
    expect(seqA.every((v) => v >= 0 && v < 1)).toBe(true);
  });

  it("draws within a range", () => {
    expect(between(fixed(0.5), [100, 200])).toBe(150);
  });
});

describe("trip", () => {
  it("replays the same traffic for the same seed", () => {
    expect(many(reference("guided-final"), "normal", 200, 1)).toEqual(
      many(reference("guided-final"), "normal", 200, 1),
    );
  });

  it("answers the starting design along its only path", () => {
    const t = trip(ctx(reference("start")), "normal", fixed(0.5));
    expect(t).toMatchObject({
      path: ["c", "a", "l1"],
      main: ["c", "a", "l1"],
      end: "ok",
      tier: "large",
      evil: false,
    });
    // base 60 / (1 − 0.48) plus a large-model answer drawn halfway through 3,100–4,100 ms
    expect(t.latencyMs).toBeCloseTo(60 / 0.52 + 3600);
  });

  it("takes the vector DB side trip and adds retrieval time", () => {
    const t = trip(ctx(reference("rag-cache")), "normal", fixed(0.9, 0));
    expect(t.path).toEqual(["c", "a", "v", "a", "k", "l1"]);
    expect(t.main).toEqual(["c", "a", "k", "l1"]);
    expect(t.latencyMs).toBeCloseTo(60 / 0.52 + 150 + 3100);
  });

  it("ends at the cache on a hit, with a short latency", () => {
    const t = trip(ctx(reference("rag-cache")), "normal", fixed(0.1, 0));
    expect(t).toMatchObject({ end: "hit", main: ["c", "a", "k"] });
    expect(t.tier).toBeUndefined();
    expect(t.latencyMs).toBeCloseTo(60 / 0.52 + 30);
  });

  it("matches the catalogue shares over many trips", () => {
    const trips = many(reference("routed"), "normal");
    expect(share(trips, (t) => t.end === "hit")).toBeCloseTo(0.35, 1);
    const answered = trips.filter((t) => t.end === "ok");
    expect(share(answered, (t) => t.tier === "small")).toBeCloseTo(0.7, 1);
  });

  it("drops about 79% of requests in the spike without a load balancer", () => {
    const trips = many(reference("start"), "spike");
    expect(share(trips, (t) => t.end === "fail")).toBeCloseTo(0.79, 1);
    expect(trips.find((t) => t.end === "fail")!.latencyMs).toBeUndefined();
  });

  it("fails at the model in an outage without a router, and uses the small model with one", () => {
    expect(trip(ctx(reference("start")), "outage", fixed(0.5))).toMatchObject({
      end: "fail",
      tier: "large",
    });
    const routed = many(reference("routed"), "outage", 500).filter((t) => t.end === "ok");
    expect(routed.every((t) => t.tier === "small")).toBe(true);
  });

  it("sends about 30% attacks in the injection scenario: blocked by a guardrail, leaked without", () => {
    const guarded = design(["c:client", "a:app", "g:guard", "l:llm-large"], ["c>a", "a>g", "g>l"]);
    const trips = many(guarded, "inject");
    expect(share(trips, (t) => t.evil)).toBeCloseTo(0.3, 1);
    expect(trips.filter((t) => t.evil).every((t) => t.end === "block")).toBe(true);

    const leak = trip(ctx(reference("start")), "inject", fixed(0.1, 0.5));
    expect(leak).toMatchObject({ evil: true, end: "leak" });
    expect(leak.latencyMs).toBeGreaterThan(0);
  });

  it("lets attacks through a guardrail that does not block injection", () => {
    const weak = withCatalogue((c) => {
      const g = c.components.find((x) => x.kind === "guard");
      if (g?.kind === "guard") g.blocksInjection = false;
    });
    const guarded = design(["c:client", "a:app", "g:guard", "l:llm-large"], ["c>a", "a>g", "g>l"]);
    expect(trip(ctx(guarded, "", weak), "inject", fixed(0.1, 0.5)).end).toBe("leak");
  });

  it("keeps the first route at a second router that cannot reach the wanted size", () => {
    // r1 (first on the board) reaches both sizes, so routing is active. The packet goes to r2
    // first, which wants the large model (0.9 ≥ 0.7) but only reaches the small one.
    const twoRouters = design(
      ["c:client", "a:app", "r1:router", "r2:router", "s:llm-small", "l:llm-large"],
      ["c>a", "a>r2", "a>r1", "r2>s", "r1>s", "r1>l"],
    );
    const c = ctx(twoRouters);
    expect(c.analysis.flags.routerActive).toBe(true);
    expect(trip(c, "normal", fixed(0.9)).path).toEqual(["c", "a", "r2", "s"]);
  });

  it("stops after the hop limit in a looping design", () => {
    const loop = design(
      ["c:client", "a:app", "g:guard", "l:llm-large"],
      ["c>a", "a>g", "g>a", "a>l"],
    );
    const t = trip(ctx(loop), "normal", fixed(0.5));
    expect(t.path).toHaveLength(15);
    expect(t.end).toBe("ok");
    expect(t.tier).toBeUndefined();
    expect(t.latencyMs).toBeCloseTo(60 / 0.52 + 80 + 3600);
  });
});
