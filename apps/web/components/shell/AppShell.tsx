import type { ReactNode } from "react";
import { Header } from "./Header";
import { SkipLink } from "./SkipLink";
import type { StepId } from "./steps";

type Props = {
  step?: StepId;
  progress?: ReactNode;
  skip?: { href: string; label: string; onClick?: () => void };
  children: ReactNode;
};

const TO_CANVAS = { href: "#stage", label: "Skip to the design canvas" };

/** Page frame. Pass `progress` for a live progress bar, or `step` for a fixed one. */
export function AppShell({ step = "brief", progress, skip = TO_CANVAS, children }: Props) {
  return (
    <>
      <SkipLink href={skip.href} onClick={skip.onClick}>
        {skip.label}
      </SkipLink>
      <div className="flex flex-col split:grid split:h-dvh split:grid-rows-[auto_minmax(0,1fr)]">
        <Header step={step} progress={progress} />
        {children}
      </div>
    </>
  );
}
