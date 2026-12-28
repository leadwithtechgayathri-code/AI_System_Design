/**
 * Problems passed in this browser session. Release 0 keeps progress in memory only;
 * it resets when the page is reloaded.
 */
const passed = new Set<string>();
const listeners = new Set<() => void>();

export const sessionProgress = {
  passed: (): ReadonlySet<string> => passed,
  record(problemId: string) {
    if (passed.has(problemId)) return;
    passed.add(problemId);
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};
