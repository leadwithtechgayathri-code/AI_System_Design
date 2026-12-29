/** A problem as the learning path shows it. */
export type PathProblem = {
  id: string;
  title: string;
  level: string;
  levelLabel: string;
  type: string;
  minutes: number;
  summary: string;
  learn: string[];
};

/** The next problem to try: the first not passed after `current`, else any not passed. */
export function nextProblem<T extends { id: string }>(
  path: readonly T[],
  passed: Readonly<Record<string, unknown>>,
  current?: string,
): T | undefined {
  const at = path.findIndex((p) => p.id === current);
  const open = (p: T) => p.id !== current && !(p.id in passed);
  return path.slice(at + 1).find(open) ?? path.find(open);
}
