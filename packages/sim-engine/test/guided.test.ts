import type { Design, Problem } from "@lab/content";
import { describe, expect, it } from "vitest";
import { run, score } from "../src/index";
import { allProblems, catalogue } from "./fixtures";

/** Plays a guided run's edits without the canvas and returns the submitted design and notes. */
function play(p: Problem): { design: Design; notes: string } {
  const design: Design = structuredClone(p.canvas.start);
  let notes = "";
  for (const s of p.guidedRun!.steps) {
    if (s.do === "add") {
      design.nodes.push({ id: s.as, kind: s.kind, tier: s.tier, x: s.at[0], y: s.at[1] });
    } else if (s.do === "connect") design.edges.push([s.from, s.to]);
    else if (s.do === "disconnect") {
      const at = design.edges.findIndex(([a, b]) => a === s.from && b === s.to);
      expect(at, `${s.from} → ${s.to} is connected`).toBeGreaterThanOrEqual(0);
      design.edges.splice(at, 1);
    } else if (s.do === "setTier") design.nodes.find((n) => n.id === s.node)!.tier = s.tier;
    else if (s.do === "submit") notes = s.notes;
  }
  return { design, notes };
}

describe("every problem", () => {
  for (const p of allProblems) {
    it(`${p.id}: the start fails, and the guided run meets every target and passes`, () => {
      const sim = { catalogue, problem: p };
      const start = run(sim, p.canvas.start);
      if (!start.ok) throw new Error(start.message);
      expect(score(start.context).pass).toBe(false);

      const { design, notes } = play(p);
      const end = run(sim, design, "normal", notes);
      if (!end.ok) throw new Error(end.message);
      expect(end.targets.filter((t) => !t.met)).toEqual([]);
      expect(score(end.context).pass).toBe(true);
    });
  }
});
