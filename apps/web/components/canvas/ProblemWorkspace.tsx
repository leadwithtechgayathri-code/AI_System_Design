"use client";

import type { Catalogue, Problem } from "@lab/content";
import { ReactFlowProvider } from "@xyflow/react";
import type { ReactNode } from "react";
import { flushSync } from "react-dom";
import type { PathProblem } from "@/lib/path";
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

type Props = {
  catalogue: Catalogue;
  problem: Problem;
  /** Every problem in learning order, for "Next problem". */
  path: PathProblem[];
  brief: ReactNode;
};

function ResultsPanel() {
  const { sim } = useLab();
  return (
    <>
      <h2 className="text-lg font-bold">Targets</h2>
      <p className="mt-1 text-[15px] text-quiet">
        {sim.normal
          ? "Results of your last run. The black mark on each bar is the target."
          : "Press Run simulation to measure the design against these."}
      </p>
      <Targets />
      <SubmitButton />
      <StressTests />
      {!sim.running && sim.tally.sent > 0 && (
        <section className="mt-6" aria-labelledby="traffic-title">
          <h3 id="traffic-title" className="mb-2 text-base font-bold">
            Traffic in the last run
          </h3>
          <LiveBar />
        </section>
      )}
      <Money />
      <RunLog />
      <Connections />
    </>
  );
}

function Body({ brief, path }: { brief: ReactNode; path: PathProblem[] }) {
  const { flow, sim, setTab } = useLab();
  const guided = useGuidedRun();
  const running = sim.running !== null;
  return (
    <AppShell
      progress={<LiveProgress />}
      skip={
        flow.review
          ? { href: "#main", label: "Skip to the review" }
          : {
              href: "#stage",
              label: "Skip to the design canvas",
              onClick: () => flushSync(() => setTab("design")),
            }
      }
    >
      {/* The workspace stays mounted under the review so the design and its results are kept. */}
      <div hidden={!!flow.review} className="contents">
        <Workspace
          briefLabelledBy="problem-title"
          brief={brief}
          canvas={
            <>
              <Toolbar onGuide={guided.available ? guided.toggle : undefined} />
              <Coach />
              <DesignCanvas />
              {/* While a run plays, live counters take the palette's place: it is locked anyway. */}
              <div className={`lab-bottom${running ? " is-running" : ""}`}>
                <Palette />
                {running && <LiveBar />}
              </div>
            </>
          }
          results={<ResultsPanel />}
        />
      </div>
      {flow.review && <ReviewPage path={path} />}
      <SubmitDialog />
      <GuidedCursor />
    </AppShell>
  );
}

/** The interactive problem page: brief, design canvas and results sharing one design state, then the review. */
export function ProblemWorkspace({ catalogue, problem, path, brief }: Props) {
  return (
    <LabProvider catalogue={catalogue} problem={problem}>
      <ReactFlowProvider>
        <Body brief={brief} path={path} />
      </ReactFlowProvider>
    </LabProvider>
  );
}
