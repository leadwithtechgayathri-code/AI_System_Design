import type { Catalogue, ComponentDef, ComponentKind } from "@lab/content";

export type Def<K extends ComponentKind> = Extract<ComponentDef, { kind: K }>;

/** The catalogue entry for a kind, typed by kind. The schema guarantees every kind is present. */
export function def<K extends ComponentKind>(catalogue: Catalogue, kind: K): Def<K> {
  return catalogue.components.find((c) => c.kind === kind) as Def<K>;
}
