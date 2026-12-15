import { STEPS, stepState, type StepId } from "./steps";

const itemStyle = {
  done: "opacity-100",
  current: "bg-on-head/16 font-semibold",
  upcoming: "opacity-75",
} as const;

const badgeStyle = {
  done: "border-current",
  current: "border-on-head bg-on-head text-head",
  upcoming: "border-current",
} as const;

export function ProgressSteps({ current }: { current: StepId }) {
  const currentIndex = STEPS.findIndex((s) => s.id === current);
  return (
    <ol aria-label="Progress" className="m-0 flex list-none flex-wrap gap-1.5 p-0">
      {STEPS.map((step, i) => {
        const state = stepState(i, currentIndex);
        return (
          <li
            key={step.id}
            aria-current={state === "current" ? "step" : undefined}
            className={`flex items-center gap-2 rounded-full py-1 pr-3 pl-1.5 text-sm ${itemStyle[state]}`}
          >
            <span
              aria-hidden="true"
              className={`grid size-6 place-items-center rounded-full border-[1.5px] text-[13px] font-semibold ${badgeStyle[state]}`}
            >
              {state === "done" ? "✓" : i + 1}
            </span>
            {step.label}
            {state === "done" && <span className="sr-only"> (done)</span>}
          </li>
        );
      })}
    </ol>
  );
}
