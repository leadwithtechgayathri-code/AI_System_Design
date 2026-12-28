"use client";

import type { Catalogue, Problem } from "@lab/content";
import { ReactFlowProvider } from "@xyflow/react";
import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/AppShell";
import { Workspace } from "@/components/shell/Workspace";
import { LabProvider } from "@/features/design/LabProvider";
import { Coach } from "./Coach";
import { Connections } from "./Connections";
import { DesignCanvas } from "./DesignCanvas";
import { LiveProgress } from "./LiveProgress";
import { Palette } from "./Palette";
import { Toolbar } from "./Toolbar";

type Props = { catalogue: Catalogue; problem: Problem; brief: ReactNode };

/** The interactive problem page: brief, design canvas and results, sharing one design state. */
export function ProblemWorkspace({ catalogue, problem, brief }: Props) {
  return (
    <LabProvider catalogue={catalogue} problem={problem}>
      <ReactFlowProvider>
        <AppShell progress={<LiveProgress />}>
          <Workspace
            briefLabelledBy="problem-title"
            brief={brief}
            canvas={
              <>
                <Toolbar />
                <Coach />
                <DesignCanvas />
                <Palette />
              </>
            }
            results={
              <>
                <h2 className="text-lg font-bold">Targets</h2>
                <p className="mt-2 text-quiet">Run the simulation to measure your design.</p>
                <Connections />
              </>
            }
          />
        </AppShell>
      </ReactFlowProvider>
    </LabProvider>
  );
}
