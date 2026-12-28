import type { Trip } from "@lab/sim-engine";
import { describe, expect, it } from "vitest";
import { FADE_MS, HIT_PAUSE_MS, planPacket, tally, type Segment } from "./schedule";

const timing = { speed: 0.5, dwellMs: { small: 300, large: 800 }, sideTripMs: 160 };
const wires: Record<string, number> = { "c>a": 100, "a>v": 50, "a>k": 100, "k>l": 200 };
const wire = (a: string, b: string): Segment | null => {
  if (wires[`${a}>${b}`] !== undefined)
    return { key: `${a}>${b}`, dir: 1, length: wires[`${a}>${b}`]! };
  if (wires[`${b}>${a}`] !== undefined)
    return { key: `${b}>${a}`, dir: -1, length: wires[`${b}>${a}`]! };
  return null;
};
const trip = (t: Partial<Trip>): Trip => ({
  path: ["c", "a", "k", "l"],
  main: ["c", "a", "k", "l"],
  end: "ok",
  evil: false,
  tier: "large",
  latencyMs: 1234,
  ...t,
});

describe("planPacket", () => {
  it("moves a question to the model, waits there, and brings the answer back", () => {
    const p = planPacket(trip({}), 1000, wire, timing);
    const moves = p.steps.filter((s) => s.kind === "move");
    expect(
      moves.map((s) => s.kind === "move" && [s.seg.key, s.seg.dir, s.phase, s.t0, s.t1]),
    ).toEqual([
      ["c>a", 1, "q", 1000, 1200],
      ["a>k", 1, "q", 1200, 1400],
      ["k>l", 1, "q", 1400, 1800],
      ["k>l", -1, "a", 2600, 3000],
      ["a>k", -1, "a", 3000, 3200],
      ["c>a", -1, "a", 3200, 3400],
    ]);
    expect(p.events.filter((e) => e.kind === "busy")).toEqual([
      { t: 1800, kind: "busy", id: "l", delta: 1 },
      { t: 2600, kind: "busy", id: "l", delta: -1 },
    ]);
    expect(p.events.at(-1)).toEqual({ t: 3400, kind: "answer", latencyMs: 1234, hit: false });
    expect(p.end).toBe(3400);
  });

  it("pauses at the vector DB on the way out only, and uses the small model's dwell", () => {
    const p = planPacket(
      trip({ path: ["c", "a", "v", "a", "k", "l"], tier: "small" }),
      0,
      wire,
      timing,
      "v",
    );
    const stays = p.steps.filter((s) => s.kind === "stay");
    expect(stays.map((s) => s.t1 - s.t0)).toEqual([160, 300]);
    expect(p.steps.filter((s) => s.kind === "move")[1]).toMatchObject({
      seg: { key: "a>v", dir: 1 },
    });
  });

  it("stops at a cache hit and answers from there", () => {
    const p = planPacket(
      trip({ path: ["c", "a", "k"], main: ["c", "a", "k"], end: "hit", tier: undefined }),
      0,
      wire,
      timing,
    );
    expect(p.events.find((e) => e.kind === "hit")).toEqual({ t: 400, kind: "hit", id: "k" });
    expect(p.events.at(-1)).toMatchObject({ kind: "answer", hit: true });
    expect(p.end).toBe(400 + HIT_PAUSE_MS + 400);
  });

  it("fades out where a request fails or is blocked, with no answer", () => {
    for (const end of ["fail", "block"] as const) {
      const p = planPacket(
        trip({ path: ["c", "a"], main: ["c", "a"], end, latencyMs: undefined }),
        0,
        wire,
        timing,
      );
      expect(p.steps.at(-1)).toMatchObject({
        kind: "die",
        seg: { key: "c>a" },
        t0: 200,
        t1: 200 + FADE_MS,
      });
      expect(p.events.some((e) => e.kind === "answer")).toBe(false);
    }
    const nowhere = planPacket(
      trip({ path: ["c"], main: ["c"], end: "fail", latencyMs: undefined }),
      0,
      wire,
      timing,
    );
    expect(nowhere.steps).toEqual([]);
    expect(nowhere.end).toBe(FADE_MS);
  });

  it("sends an attack as a diamond and leaked data back as squares", () => {
    const p = planPacket(trip({ evil: true, end: "leak" }), 0, wire, timing);
    const phases = p.steps.flatMap((s) => (s.kind === "move" ? [s.phase] : []));
    expect(phases).toEqual(["x", "x", "x", "l", "l", "l"]);
    expect(p.events.some((e) => e.kind === "leak")).toBe(true);
  });

  it("skips hops with no wire and dwells as large when the tier is unknown", () => {
    const p = planPacket(
      trip({ path: ["c", "a", "zz", "k", "l"], tier: undefined }),
      0,
      wire,
      timing,
    );
    // a → zz and zz → k have no wire: only c → a and k → l move on the way out.
    expect(p.steps.filter((s) => s.kind === "move" && s.phase === "q")).toHaveLength(2);
    const stay = p.steps.find((s) => s.kind === "stay")!;
    expect(stay.t1 - stay.t0).toBe(800);
  });
});

describe("tally", () => {
  it("counts sent, answered, cache hits and failures", () => {
    const t = tally([
      trip({}),
      trip({ end: "hit", latencyMs: 50 }),
      trip({ end: "fail", latencyMs: undefined }),
      trip({ end: "block", latencyMs: undefined }),
    ]);
    expect(t).toEqual({ sent: 4, answered: 2, hits: 1, failed: 1, latencies: [1234, 50] });
  });
});
