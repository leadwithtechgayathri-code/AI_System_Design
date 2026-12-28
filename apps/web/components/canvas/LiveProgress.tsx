"use client";

import { ProgressSteps } from "@/components/shell/ProgressSteps";
import { useLab } from "@/features/design/LabProvider";

export function LiveProgress() {
  return <ProgressSteps current={useLab().state.step} />;
}
