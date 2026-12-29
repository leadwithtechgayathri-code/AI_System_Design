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

type Props = {
  current: StepId;
  done?: ReadonlySet<StepId>;
  /** The last step is complete too (a passed review). */
  finished?: boolean;
};

const NONE: ReadonlySet<StepId> = new Set();

export function ProgressSteps({ current, done = NONE, finished = false }: Props) {
  return (
    <ol aria-label="Progress" className="m-0 flex list-none flex-wrap gap-0.5 p-0 split:gap-1.5">
      {STEPS.map((step, i) => {
        const state = stepState(step.id, current, done);
        return (
          <li
            key={step.id}
            aria-current={state === "current" ? "step" : undefined}
            className={`flex items-center gap-2 rounded-full py-1 pr-1.5 pl-1.5 text-sm split:pr-3 ${itemStyle[state]}`}
          >
            <span
              aria-hidden="true"
              className={`grid size-6 place-items-center rounded-full border-[1.5px] text-[13px] font-semibold ${badgeStyle[state]}`}
            >
              {state === "done" || (finished && step.id === current) ? "✓" : i + 1}
            </span>
            {/* Small screens: only the current step shows its name; all are still read out. */}
            <span className={state === "current" ? "" : "max-split:sr-only"}>{step.label}</span>
            {state === "done" && <span className="sr-only"> (done)</span>}
          </li>
        );
      })}
    </ol>
  );
}
