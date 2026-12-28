/**
 * Problems passed in this browser session, by level. Release 0 keeps progress in memory only;
 * it resets when the page is reloaded.
 */
const passed = new Map<string, string>(); // problem id → level id
let version = 0;
const listeners = new Set<() => void>();

export const sessionProgress = {
  /** Changes whenever a new problem is passed (a snapshot for useSyncExternalStore). */
  version: () => version,
  passedIn(level: string): number {
    return [...passed.values()].filter((l) => l === level).length;
  },
  record(problemId: string, level: string) {
    if (passed.has(problemId)) return;
    passed.set(problemId, level);
    version++;
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};
