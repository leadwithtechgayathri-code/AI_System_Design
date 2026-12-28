import type { Catalogue, ComponentKind, Design, LlmTier, Problem } from "@lab/content";
import { loadContent } from "@lab/content/load";
import { analyze } from "../src/analyze";
import { Context } from "../src/context";
import type { Sim } from "../src/types";

const content = loadContent();
export const catalogue = content.catalogue;
export const problem = content.problems.find((p) => p.id === "returns-policy-bot")!;
export const allProblems = content.problems;
export const sim: Sim = { catalogue, problem };

/** A reference design from the problem file. */
export function reference(id: string): Design {
  return problem.reference.designs.find((d) => d.id === id)!.design;
}

type NodeSpec = `${string}:${ComponentKind}` | `${string}:llm-${LlmTier}`;

/** Builds a design from "id:kind" strings and "a>b" edges, e.g. design(["c:client","a:app"], ["c>a"]). */
export function design(nodes: NodeSpec[], edges: string[]): Design {
  return {
    nodes: nodes.map((spec, i) => {
      const [id, kind] = spec.split(":") as [string, string];
      const [k, tier] = kind.split("-") as [ComponentKind, LlmTier | undefined];
      return { id, kind: k, ...(tier && { tier }), x: i * 10, y: 0 };
    }),
    edges: edges.map((e) => e.split(">") as [string, string]),
  };
}

export function ctx(d: Design, notes = "", s: Sim = sim): Context {
  return new Context(s, analyze(d), notes);
}

/** A copy of the problem with one part changed, for edge cases the real file does not hit. */
export function withProblem(change: (p: Problem) => void): Sim {
  const copy = structuredClone(problem);
  change(copy);
  return { catalogue, problem: copy };
}

export function withCatalogue(change: (c: Catalogue) => void): Sim {
  const copy = structuredClone(catalogue);
  change(copy);
  return { catalogue: copy, problem };
}
