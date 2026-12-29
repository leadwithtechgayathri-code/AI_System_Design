/** Problems passed, kept in this browser (localStorage). There are no accounts yet. */
export type PassedProblem = { level: string; best: number };
export type Progress = Readonly<Record<string, PassedProblem>>;

const KEY = "lab-progress";
export const NO_PROGRESS: Progress = {};
const listeners = new Set<() => void>();
let raw: string | null = null;
let cached: Progress = NO_PROGRESS;

/** Reads saved progress, ignoring anything that is not in the expected shape. */
export function parseProgress(text: string | null): Progress {
  if (!text) return NO_PROGRESS;
  try {
    const data: unknown = JSON.parse(text);
    if (typeof data !== "object" || data === null) return NO_PROGRESS;
    return Object.fromEntries(
      Object.entries(data).filter(
        ([, v]) => typeof v?.level === "string" && typeof v?.best === "number",
      ),
    );
  } catch {
    return NO_PROGRESS;
  }
}

/** Progress after passing a problem: the best score is kept. */
export function withPass(p: Progress, id: string, level: string, score: number): Progress {
  return { ...p, [id]: { level, best: Math.max(score, p[id]?.best ?? 0) } };
}

export function readProgress(): Progress {
  let text = raw;
  try {
    text = localStorage.getItem(KEY);
  } catch {
    // Storage blocked: progress lasts for this page view only.
  }
  if (text !== raw) {
    raw = text;
    cached = parseProgress(text);
  }
  return cached;
}

export function recordPass(id: string, level: string, score: number): void {
  cached = withPass(readProgress(), id, level, score);
  raw = JSON.stringify(cached);
  try {
    localStorage.setItem(KEY, raw);
  } catch {
    // As above.
  }
  listeners.forEach((l) => l());
}

export function subscribeProgress(l: () => void): () => void {
  listeners.add(l);
  window.addEventListener("storage", l);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", l);
  };
}
