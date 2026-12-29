export const STEPS = [
  { id: "brief", label: "Brief" },
  { id: "design", label: "Design" },
  { id: "simulate", label: "Simulate" },
  { id: "review", label: "Review" },
] as const;

export type StepId = (typeof STEPS)[number]["id"];
export type StepState = "done" | "current" | "upcoming";

/** A step is ticked only when the learner has really done it, not because a later one is open. */
export function stepState(id: StepId, current: StepId, done: ReadonlySet<StepId>): StepState {
  if (id === current) return "current";
  return done.has(id) ? "done" : "upcoming";
}
