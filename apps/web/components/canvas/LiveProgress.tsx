"use client";

import { ProgressSteps } from "@/components/shell/ProgressSteps";
import type { StepId } from "@/components/shell/steps";
import { useLab } from "@/features/design/LabProvider";

/** The four steps, ticked from what the learner has actually done. */
export function LiveProgress() {
  const { state, canSubmit, edited, flow } = useLab();
  const done = new Set<StepId>();
  if (state.step !== "brief") done.add("brief");
  if (edited && canSubmit) done.add("design");
  if (canSubmit) done.add("simulate");
  return <ProgressSteps current={state.step} done={done} finished={!!flow.review?.result.pass} />;
}
