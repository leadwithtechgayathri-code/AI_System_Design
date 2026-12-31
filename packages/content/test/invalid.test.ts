import { rmSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkContent, ContentError, loadContent } from "../src/load";
import { brokenCopy, remove, set } from "./helpers";

const P = "problems/returns-policy-bot.json";
const F = "content/problems/returns-policy-bot.json";

type Case = {
  name: string;
  file?: string;
  mutate: Parameters<typeof brokenCopy>[1];
  expected: string;
};

const cases: Case[] = [
  {
    name: "a missing field",
    mutate: (j) => remove(j, ["title"]),
    expected: `${F} → title: Invalid input: expected string, received undefined`,
  },
  {
    name: "a number written as text",
    mutate: (j) => set(j, ["requirements", "traffic", "peakRps"], "12"),
    expected: `${F} → requirements.traffic.peakRps: Invalid input: expected number, received string`,
  },
  {
    name: "a misspelt key",
    mutate: (j) => set(j, ["titel"], "x"),
    expected: `${F} → (top level): Unrecognized key: "titel"`,
  },
  {
    name: "an unknown component kind",
    mutate: (j) => set(j, ["palette", 0, "kind"], "queue"),
    expected: `${F} → palette[0].kind: Invalid option`,
  },
  {
    name: "an edge to a node that does not exist",
    mutate: (j) => set(j, ["canvas", "start", "edges", 1], ["a", "zz"]),
    expected: `${F} → canvas.start.edges[1][1]: no node with id "zz"`,
  },
  {
    name: "an edge into Users",
    mutate: (j) => set(j, ["canvas", "start", "edges", 1], ["a", "c"]),
    expected: `${F} → canvas.start.edges[1][1]: Users cannot be a target`,
  },
  {
    name: "an LLM node without a tier",
    mutate: (j) => remove(j, ["canvas", "start", "nodes", 2, "tier"]),
    expected: `${F} → canvas.start.nodes[2].tier: give a tier (small or large) for an llm node`,
  },
  {
    name: "a rubric that does not add up to 100",
    mutate: (j) => set(j, ["rubric", 0, "max"], 25),
    expected: `${F} → pass: the score must add up to 100: targetsWeight 40 + rubricWeight 0.6 × rubric maximum 105 = 103`,
  },
  {
    name: "rules that can exceed a dimension's maximum",
    mutate: (j) => set(j, ["rubric", 1, "rules", 0, "points"], 15),
    expected: `${F} → rubric[1].rules: rules can give 23 points but "Architecture soundness" has a maximum of 20`,
  },
  {
    name: "a condition naming a target that does not exist",
    mutate: (j) => set(j, ["rubric", 3, "rules", 0, "if", "target"], "speed"),
    expected: `${F} → rubric[3].rules[0].if.target: no target with id "speed"; targets are avg, cost, hall, err`,
  },
  {
    name: "an unknown placeholder in a message",
    mutate: (j) => set(j, ["simulation", "log", 0, "text"], "Saved {money}"),
    expected: `${F} → simulation.log[0].text: unknown placeholder {money}`,
  },
  {
    name: "a hint fallback that does not exist",
    mutate: (j) => set(j, ["hints", "fallback"], "scale"),
    expected: `${F} → hints.fallback: no hint with id "scale"`,
  },
  {
    name: "a text target compared with <",
    mutate: (j) => set(j, ["requirements", "targets", 2, "op"], "<"),
    expected: `${F} → requirements.targets[2].op: a text target ("Low") can only use "=="`,
  },
  {
    name: "an id that does not match the file name",
    mutate: (j) => set(j, ["id"], "returns-bot"),
    expected: `${F} → id: "returns-bot" must match the file name "returns-policy-bot"`,
  },
  {
    name: "broken JSON",
    mutate: () => '{ "id": "returns-policy-bot", }',
    expected: `${F} → `,
  },
  {
    name: "a guided-run step naming a component that does not exist yet",
    mutate: (j) => set(j, ["guidedRun", "steps", 4, "to"], "zz"),
    expected: `${F} → guidedRun.steps[4].to: no component "zz" at this point of the guided run`,
  },
  {
    name: "a guided run that does not end with a submit",
    mutate: (j) => ((j.guidedRun as { steps: unknown[] }).steps.pop(), undefined),
    expected: `${F} → guidedRun.steps: the guided run must end with a submit step`,
  },
  {
    name: "a lesson question with no correct answer",
    file: "lessons/how-a-question-travels.json",
    mutate: (j) => set(j, ["check", 0, "options", 1, "correct"], false),
    expected:
      "content/lessons/how-a-question-travels.json → check[0].options: mark exactly one option as correct",
  },
  {
    name: "a lesson that leads to a problem that does not exist",
    file: "lessons/how-a-question-travels.json",
    mutate: (j) => set(j, ["problem"], "nope"),
    expected: 'content/lessons/how-a-question-travels.json → problem: no L1 problem "nope"',
  },
  {
    name: "an ordering exercise that gives itself away",
    file: "lessons/how-a-question-travels.json",
    mutate: (j) => set(j, ["blocks", 4, "steps"], ["a", "b", "c"]),
    expected:
      "content/lessons/how-a-question-travels.json → blocks[4].steps: the right order is also alphabetical",
  },
  {
    name: "a lesson comparison that mixes models without a router",
    file: "lessons/what-each-answer-costs.json",
    mutate: (j) => set(j, ["blocks", 1, "options", 2, "parts"], []),
    expected:
      'content/lessons/what-each-answer-costs.json → blocks[1]: "Easy to small, hard to large": use model "mix" together with a router',
  },
  {
    name: "a lesson comparison without a problem",
    file: "lessons/what-each-answer-costs.json",
    mutate: (j) => set(j, ["problem"], undefined),
    expected:
      "content/lessons/what-each-answer-costs.json → blocks[1]: a compare block needs the lesson to name its problem",
  },
  {
    name: "a negative component cost",
    file: "components.json",
    mutate: (j) => set(j, ["components", 1, "monthlyCost"], -5),
    expected:
      "content/components.json → components[1].monthlyCost: Too small: expected number to be >=0",
  },
  {
    name: "a catalogue missing a component",
    file: "components.json",
    mutate: (j) => (j.components as unknown[]).pop(),
    expected: 'content/components.json → components: missing the "mon" component',
  },
  {
    name: "a missing level",
    file: "levels.json",
    mutate: (j) => (j.levels as unknown[]).pop(),
    expected: "content/levels.json → levels: Too small: expected array to have exactly 5 items",
  },
];

describe("invalid content fails with a clear message", () => {
  it.each(cases)("$name", ({ file = P, mutate, expected }) => {
    const result = checkContent(brokenCopy(file, mutate));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(
      result.lines.some((l) => l.startsWith(expected)),
      result.lines.join("\n"),
    ).toBe(true);
  });

  it("loadContent throws a ContentError listing every problem", () => {
    const dir = brokenCopy(P, (j) => {
      remove(j, ["title"]);
      set(j, ["minutes"], 0);
    });
    let error: unknown;
    try {
      loadContent(dir);
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(ContentError);
    expect((error as ContentError).lines).toHaveLength(2);
    expect((error as ContentError).message).toMatch(/^Invalid content:\n {2}content\/problems/);
  });

  it("reports a folder with no problems", () => {
    const dir = brokenCopy(P, () => "{}");
    rmSync(`${dir}/problems`, { recursive: true });
    const result = checkContent(dir);
    expect(!result.ok && result.lines).toEqual(["content/problems → no problem files found"]);
  });
});
