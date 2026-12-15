export const STEPS = [
  { id: "brief", label: "Brief" },
  { id: "design", label: "Design" },
  { id: "simulate", label: "Simulate" },
  { id: "review", label: "Review" },
] as const;

export type StepId = (typeof STEPS)[number]["id"];
export type StepState = "done" | "current" | "upcoming";

export function stepState(index: number, currentIndex: number): StepState {
  if (index < currentIndex) return "done";
  return index === currentIndex ? "current" : "upcoming";
}
