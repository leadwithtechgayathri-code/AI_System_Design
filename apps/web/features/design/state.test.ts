import { loadProblem } from "@lab/content/load";
import { describe, expect, it } from "vitest";
import {
  canConnect,
  designReducer,
  HISTORY_LIMIT,
  initialState,
  slotFor,
  type DesignAction,
  type DesignState,
} from "./state";

const problem = loadProblem("returns-policy-bot");
const reduce = designReducer(problem);
const start = () => initialState(problem);
const apply = (s: DesignState, ...actions: DesignAction[]) => actions.reduce(reduce, s);

describe("design state", () => {
  it("starts from the problem's starting canvas on the Brief step", () => {
    const s = start();
    expect(s.design).toEqual(problem.canvas.start);
    expect(s.design).not.toBe(problem.canvas.start);
    expect([s.step, s.history]).toEqual(["brief", []]);
  });

  it("adds a component at its palette slot, moving down past occupied slots", () => {
    let s = apply(start(), { type: "add", kind: "cache" });
    expect(s.design.nodes.at(-1)).toMatchObject({ id: "n1", kind: "cache", x: 390, y: 350 });
    expect(s.lastAdded).toBe("n1");
    expect(s.step).toBe("design");
    s = apply(s, { type: "add", kind: "cache" });
    expect(s.design.nodes.at(-1)).toMatchObject({ id: "n2", x: 390, y: 420 });
  });

  it("adds an LLM with its tier, defaulting to large, and drops at a point clamped to the board", () => {
    const s = apply(
      start(),
      { type: "add", kind: "llm", tier: "small" },
      { type: "add", kind: "llm" },
    );
    expect(s.design.nodes.slice(-2).map((n) => n.tier)).toEqual(["small", "large"]);
    const dropped = apply(start(), { type: "add", kind: "guard", at: { x: 5000, y: -20 } });
    expect(dropped.design.nodes.at(-1)).toMatchObject({ x: 800, y: 0 });
  });

  it("finds a slot for kinds with no palette entry, and gives up moving after a few tries", () => {
    const noPalette = { ...problem, palette: [] };
    expect(slotFor(noPalette, problem.canvas.start, "mon")).toEqual({ x: 390, y: 410 });
    const crowded = {
      ...problem.canvas.start,
      nodes: Array.from({ length: 10 }, (_, i) => ({
        id: `x${i}`,
        kind: "app" as const,
        x: 390,
        y: (i * 70) % 440,
      })),
    };
    expect(slotFor(problem, crowded, "cache").x).toBe(390);
  });

  it("skips ids already on the board", () => {
    const s = start();
    s.design.nodes.push({ id: "n1", kind: "app", x: 0, y: 0 });
    expect(apply(s, { type: "add", kind: "app" }).design.nodes.at(-1)!.id).toBe("n2");
  });

  it("connects, refusing self, duplicate, missing and into-Users connections", () => {
    const s = start();
    expect(canConnect(s.design, "a", "a")).toBe(false);
    expect(canConnect(s.design, "c", "a")).toBe(false);
    expect(canConnect(s.design, "a", "c")).toBe(false);
    expect(canConnect(s.design, "a", "zz")).toBe(false);
    expect(canConnect(s.design, "zz", "a")).toBe(false);
    expect(canConnect(s.design, "l1", "a")).toBe(true);
    expect(apply(s, { type: "connect", from: "c", to: "a" })).toBe(s);
    const joined = apply(s, { type: "connect", from: "l1", to: "a" });
    expect(joined.design.edges.at(-1)).toEqual(["l1", "a"]);
  });

  it("disconnects an existing connection and ignores a missing one", () => {
    const s = start();
    expect(apply(s, { type: "disconnect", from: "a", to: "c" })).toBe(s);
    expect(apply(s, { type: "disconnect", from: "a", to: "l1" }).design.edges).toEqual([
      ["c", "a"],
    ]);
  });

  it("removes a component with its connections, but never Users", () => {
    const s = start();
    expect(apply(s, { type: "remove", id: "c" })).toBe(s);
    expect(apply(s, { type: "remove", id: "zz" })).toBe(s);
    const removed = apply(s, { type: "remove", id: "a" });
    expect(removed.design.nodes.map((n) => n.id)).toEqual(["c", "l1"]);
    expect(removed.design.edges).toEqual([]);
  });

  it("switches an LLM's size and ignores other components", () => {
    const s = start();
    expect(apply(s, { type: "toggleTier", id: "l1" }).design.nodes[2]!.tier).toBe("small");
    expect(
      apply(s, { type: "toggleTier", id: "l1" }, { type: "toggleTier", id: "l1" }).design.nodes[2]!
        .tier,
    ).toBe("large");
    expect(apply(s, { type: "toggleTier", id: "a" })).toBe(s);
  });

  it("counts a drag as one undo step, and a click without movement as none", () => {
    const s = start();
    const clicked = apply(s, { type: "dragStart" }, { type: "dragEnd", moved: false });
    expect([clicked.history.length, clicked.step]).toEqual([0, "brief"]);

    const dragged = apply(
      s,
      { type: "dragStart" },
      { type: "dragMove", id: "a", x: 300, y: 100 },
      { type: "dragMove", id: "a", x: 310, y: 2000 },
      { type: "dragEnd", moved: true },
    );
    expect(dragged.design.nodes[1]).toMatchObject({ x: 310, y: 456 });
    expect([dragged.history.length, dragged.step]).toEqual([1, "design"]);
    expect(apply(dragged, { type: "undo" }).design).toEqual(s.design);
  });

  it("groups arrow-key moves on one component into one undo step", () => {
    const s = start();
    const moved = apply(
      s,
      { type: "nudge", id: "a", dx: 10, dy: 0 },
      { type: "nudge", id: "a", dx: 10, dy: 0 },
      { type: "nudge", id: "a", dx: 0, dy: -10 },
    );
    expect(moved.design.nodes[1]).toMatchObject({ x: 220, y: 220 });
    expect(moved.history).toHaveLength(1);
    const other = apply(moved, { type: "nudge", id: "c", dx: -50, dy: 0 });
    expect([other.history.length, other.design.nodes[0]!.x]).toEqual([2, 0]);
    expect(apply(s, { type: "nudge", id: "zz", dx: 1, dy: 1 })).toBe(s);
  });

  it("undoes up to the last 60 changes", () => {
    let s = start();
    for (let i = 0; i < HISTORY_LIMIT + 5; i++) s = apply(s, { type: "add", kind: "mon" });
    expect(s.history).toHaveLength(HISTORY_LIMIT);
    for (let i = 0; i < HISTORY_LIMIT; i++) s = apply(s, { type: "undo" });
    expect(s.design.nodes).toHaveLength(3 + 5);
    expect(apply(s, { type: "undo" })).toBe(s);
  });

  it("moves to a step without touching the design or history", () => {
    const s = apply(start(), { type: "add", kind: "mon" });
    const sim = apply(s, { type: "step", step: "simulate" });
    expect([sim.step, sim.design, sim.history]).toEqual(["simulate", s.design, s.history]);
  });

  it("resets to the starting canvas and clears the history", () => {
    const s = apply(start(), { type: "add", kind: "mon" }, { type: "remove", id: "a" });
    const reset = apply(s, { type: "reset", start: problem.canvas.start });
    expect(reset.design).toEqual(problem.canvas.start);
    expect([reset.history, reset.step]).toEqual([[], "design"]);
  });
});
