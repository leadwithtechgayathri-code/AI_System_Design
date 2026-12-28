import { ProgressSteps } from "./ProgressSteps";
import type { ReactNode } from "react";
import type { StepId } from "./steps";
import { ThemeToggle } from "./ThemeToggle";

function Logo() {
  return (
    <svg
      viewBox="0 0 26 26"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden="true"
      className="size-[26px]"
    >
      <rect x="2" y="9" width="7" height="8" rx="2" />
      <rect x="17" y="3" width="7" height="8" rx="2" />
      <rect x="17" y="15" width="7" height="8" rx="2" />
      <path d="M9 13h4m0 0V7h4m-4 6v6h4" />
    </svg>
  );
}

export function Header({ step, progress }: { step: StepId; progress?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-2.5 bg-head px-[max(2vw,16px)] py-2.5 text-on-head">
      <div className="flex items-center gap-2.5 font-display text-lg font-bold">
        <Logo />
        AI System Design Lab
      </div>
      <nav aria-label="Problem steps" className="split:ml-auto">
        {progress ?? <ProgressSteps current={step} />}
      </nav>
      <ThemeToggle />
    </header>
  );
}
