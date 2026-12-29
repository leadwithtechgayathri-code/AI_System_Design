import "server-only";
import { loadContent } from "@lab/content/load";
import type { Problem } from "@lab/content";
import type { PathProblem } from "./path";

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

/** Every problem in learning order: by level, then by its place in the level. */
export function learningPath(): PathProblem[] {
  return [...content().problems]
    .sort((a, b) => a.level.localeCompare(b.level) || a.order - b.order)
    .map(({ id, title, level, type, minutes, summary, learn }) => ({
      id,
      title,
      level,
      levelLabel: levelLabel(level),
      type,
      minutes,
      summary,
      learn,
    }));
}
