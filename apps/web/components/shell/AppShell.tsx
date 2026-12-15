import type { ReactNode } from "react";
import { Header } from "./Header";
import { SkipLink } from "./SkipLink";
import type { StepId } from "./steps";

export function AppShell({ step, children }: { step: StepId; children: ReactNode }) {
  return (
    <>
      <SkipLink href="#stage">Skip to the design canvas</SkipLink>
      <div className="flex flex-col split:grid split:h-dvh split:grid-rows-[auto_minmax(0,1fr)]">
        <Header step={step} />
        {children}
      </div>
    </>
  );
}
