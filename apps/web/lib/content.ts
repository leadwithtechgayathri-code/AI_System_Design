import "server-only";
import { loadContent } from "@lab/content/load";
import type { Problem } from "@lab/content";

/** All content, validated once per server process (at build time for static pages). */
export function content() {
  return loadContent();
}

export function getProblem(id: string): Problem | undefined {
  return content().problems.find((p) => p.id === id);
}

export function levelLabel(id: Problem["level"]): string {
  const level = content().levels.levels.find((l) => l.id === id);
  return level ? `${level.id} ${level.name}` : id;
}
