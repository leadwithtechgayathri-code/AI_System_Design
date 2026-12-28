import type { Catalogue, ComponentKind, DesignNode, Problem } from "@lab/content";

export function componentDef(catalogue: Catalogue, kind: ComponentKind) {
  return catalogue.components.find((c) => c.kind === kind)!;
}

/** Spoken and listed name: "LLM, large model" for models, the component name otherwise. */
export function nodeLabel(catalogue: Catalogue, n: Pick<DesignNode, "kind" | "tier">): string {
  const name = componentDef(catalogue, n.kind).name;
  return n.kind === "llm" ? `${name}, ${n.tier} model` : name;
}

/** Subtitle under the name; the problem can override the catalogue's. */
export function nodeSubtitle(catalogue: Catalogue, problem: Problem, kind: ComponentKind): string {
  return problem.canvas.subtitles[kind] ?? componentDef(catalogue, kind).subtitle;
}

/** Palette button text: "LLM (small)" for models, the palette label otherwise. */
export function paletteLabel(catalogue: Catalogue, kind: ComponentKind, tier?: string): string {
  const label = componentDef(catalogue, kind).paletteLabel;
  return tier ? `${label} (${tier})` : label;
}
