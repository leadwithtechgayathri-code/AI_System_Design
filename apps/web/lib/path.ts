/** A lesson or problem as the learning path shows it. */
export type PathItem = {
  kind: "lesson" | "problem";
  /** Key in saved progress: the problem id, or "lesson/<id>". */
  id: string;
  href: string;
  title: string;
  level: string;
  levelLabel: string;
  /** "Lesson", or the problem type. */
  type: string;
  minutes: number;
  summary: string;
  learn: string[];
};

/** The next item to do: the first not done after `current`, else any not done. */
export function nextItem<T extends { id: string }>(
  path: readonly T[],
  done: Readonly<Record<string, unknown>>,
  current?: string,
): T | undefined {
  const at = path.findIndex((p) => p.id === current);
  const open = (p: T) => p.id !== current && !(p.id in done);
  return path.slice(at + 1).find(open) ?? path.find(open);
}

type Ordered = { id: string; level: string; order: number };

/** Learning order: by level; each lesson, then the problem that practises it; then other problems. */
export function inLearningOrder<
  L extends Ordered & { problem?: string | undefined },
  P extends Ordered,
>(lessons: readonly L[], problems: readonly P[]): (L | P)[] {
  const byOrder = (a: Ordered, b: Ordered) => a.order - b.order;
  const levels = [...new Set([...lessons, ...problems].map((x) => x.level))].sort();
  return levels.flatMap((level) => {
    const left = problems.filter((p) => p.level === level).sort(byOrder);
    const taught = lessons
      .filter((l) => l.level === level)
      .sort(byOrder)
      .flatMap((l): (L | P)[] => {
        const at = left.findIndex((p) => p.id === l.problem);
        return at < 0 ? [l] : [l, ...left.splice(at, 1)];
      });
    return [...taught, ...left];
  });
}
