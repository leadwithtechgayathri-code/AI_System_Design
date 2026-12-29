import "server-only";
import { loadContent } from "@lab/content/load";
import type { Lesson, Problem } from "@lab/content";
import { inLearningOrder, type PathItem } from "./path";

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

export function getLesson(id: string): Lesson | undefined {
  return content().lessons.find((l) => l.id === id);
}

/** Every lesson and problem in learning order. */
export function learningPath(): PathItem[] {
  const { lessons, problems } = content();
  return inLearningOrder(lessons, problems).map((x): PathItem => {
    const { title, level, minutes, summary, learn } = x;
    const common = { title, level, levelLabel: levelLabel(level), minutes, summary, learn };
    if ("blocks" in x) {
      const id = `lesson/${x.id}`;
      return { ...common, kind: "lesson", id, href: `/lessons/${x.id}`, type: "Lesson" };
    }
    return { ...common, kind: "problem", id: x.id, href: `/problems/${x.id}`, type: x.type };
  });
}
