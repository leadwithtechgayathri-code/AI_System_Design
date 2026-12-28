"use client";

import type { Catalogue, Levels, Problem } from "@lab/content";
import { ReactFlowProvider } from "@xyflow/react";
import type { ReactNode } from "react";
import { Money } from "@/components/results/Money";
import { RunLog } from "@/components/results/RunLog";
import { StressTests } from "@/components/results/StressTests";
import { SubmitButton } from "@/components/results/SubmitButton";
import { Targets } from "@/components/results/Targets";
import { ReviewPage } from "@/components/review/ReviewPage";
import { SubmitDialog } from "@/components/review/SubmitDialog";
import { AppShell } from "@/components/shell/AppShell";
import { Workspace } from "@/components/shell/Workspace";
import { useGuidedRun } from "@/features/guided/useGuidedRun";
import { LabProvider, useLab } from "@/features/design/LabProvider";
import { Coach } from "./Coach";
import { Connections } from "./Connections";
import { DesignCanvas } from "./DesignCanvas";
import { GuidedCursor } from "./GuidedCursor";
import { LiveBar } from "./LiveBar";
import { LiveProgress } from "./LiveProgress";
import { Palette } from "./Palette";
import { Toolbar } from "./Toolbar";

type Props = { catalogue: Catalogue; problem: Problem; levels: Levels["levels"]; brief: ReactNode };

function Body({ brief, levels }: { brief: ReactNode; levels: Props["levels"] }) {
  const { flow } = useLab();
  const guided = useGuidedRun();
  return (
    <AppShell progress={<LiveProgress />}>
      {/* The workspace stays mounted under the review so the design and its results are kept. */}
      <div hidden={!!flow.review} className="contents">
        <Workspace
          briefLabelledBy="problem-title"
          brief={brief}
          canvas={
            <>
              <Toolbar onGuide={guided.available ? guided.toggle : undefined} />
              <Coach />
              <LiveBar />
              <DesignCanvas />
              <Palette />
            </>
          }
          results={
            <>
              <h2 className="text-lg font-bold">Targets</h2>
              <p className="mt-1 text-[15px] text-quiet">
                Run the simulation to measure your design.
              </p>
              <Targets />
              <SubmitButton />
              <StressTests />
              <Money />
              <RunLog />
              <Connections />
            </>
          }
        />
      </div>
      {flow.review && <ReviewPage levels={levels} />}
      <SubmitDialog />
      <GuidedCursor />
    </AppShell>
  );
}

/** The interactive problem page: brief, design canvas and results sharing one design state, then the review. */
export function ProblemWorkspace({ catalogue, problem, levels, brief }: Props) {
  return (
    <LabProvider catalogue={catalogue} problem={problem}>
      <ReactFlowProvider>
        <Body brief={brief} levels={levels} />
      </ReactFlowProvider>
    </LabProvider>
  );
}
