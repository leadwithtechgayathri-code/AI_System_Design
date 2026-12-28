import type { ReactNode } from "react";
import { Header } from "./Header";
import { SkipLink } from "./SkipLink";
import type { StepId } from "./steps";

type Props = { step?: StepId; progress?: ReactNode; children: ReactNode };

/** Page frame. Pass `progress` for a live progress bar, or `step` for a fixed one. */
export function AppShell({ step = "brief", progress, children }: Props) {
  return (
    <>
      <SkipLink href="#stage">Skip to the design canvas</SkipLink>
      <div className="flex flex-col split:grid split:h-dvh split:grid-rows-[auto_minmax(0,1fr)]">
        <Header step={step} progress={progress} />
        {children}
      </div>
    </>
  );
}
