import type { ComponentKind, Design, Flag } from "@lab/content";
import type { Analysis } from "./types";

export const NO_MODEL = "Requests never reach a model. Connect a path from Users to an LLM.";
export const NO_APP =
  "Users reach the model with no app server in between, so API keys and prompts would sit in the browser. Route requests through the App server.";

const NO_FLAGS: Record<Flag, boolean> = {
  valid: false,
  cache: false,
  routerActive: false,
  rag: false,
  guard: false,
  lb: false,
  mon: false,
};

function reach(start: string[], adj: ReadonlyMap<string, readonly string[]>): Set<string> {
  const seen = new Set(start);
  const queue = [...start];
  while (queue.length) {
    for (const next of adj.get(queue.shift()!)!) {
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return seen;
}

/**
 * Works out which components requests actually pass through, and the design facts
 * the rules use. See docs/SIMULATION_SPEC.md, analyze(design).
 */
export function analyze(design: Design): Analysis {
  const byId = new Map(design.nodes.map((n) => [n.id, n]));
  const out = new Map<string, string[]>(design.nodes.map((n) => [n.id, []]));
  const inn = new Map<string, string[]>(design.nodes.map((n) => [n.id, []]));
  for (const [a, b] of design.edges) {
    if (byId.has(a) && byId.has(b)) {
      out.get(a)!.push(b);
      inn.get(b)!.push(a);
    }
  }

  const client = design.nodes.find((n) => n.kind === "client");
  const llms = design.nodes.filter((n) => n.kind === "llm").map((n) => n.id);
  const fromUsers = reach(client ? [client.id] : [], out);
  const toModel = reach(llms, inn);
  const onPath = new Set([...fromUsers].filter((id) => toModel.has(id)));
  const on = (k: ComponentKind) => design.nodes.filter((n) => n.kind === k && onPath.has(n.id));
  const base = { design, onPath, out, model: "large" as const };

  if (!on("llm").length) return { ...base, valid: false, message: NO_MODEL, flags: NO_FLAGS };
  if (!on("app").length) return { ...base, valid: false, message: NO_APP, flags: NO_FLAGS };

  const router = on("router")[0];
  const routerTiers = router
    ? out
        .get(router.id)!
        .map((id) => byId.get(id)!)
        .filter((n) => n.kind === "llm")
        .map((n) => n.tier)
    : [];
  const routerActive = routerTiers.includes("small") && routerTiers.includes("large");
  const tiers = on("llm").map((n) => n.tier);
  const model = routerActive ? "mix" : tiers.includes("large") ? "large" : "small";

  const neighbours = (id: string) => [...out.get(id)!, ...inn.get(id)!];
  const vector = design.nodes.find(
    (n) =>
      n.kind === "vector" &&
      neighbours(n.id).some((x) => onPath.has(x) && byId.get(x)!.kind !== "client"),
  );
  const mon = design.nodes.some(
    (n) => n.kind === "mon" && neighbours(n.id).some((x) => onPath.has(x)),
  );

  return {
    ...base,
    valid: true,
    model,
    vectorId: vector?.id,
    flags: {
      valid: true,
      cache: on("cache").length > 0,
      routerActive,
      rag: vector !== undefined,
      guard: on("guard").length > 0,
      lb: on("lb").length > 0,
      mon,
    },
  };
}
