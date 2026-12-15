import { AppShell } from "@/components/shell/AppShell";
import { Workspace } from "@/components/shell/Workspace";

export default function Home() {
  return (
    <AppShell step="brief">
      <Workspace
        briefLabelledBy="problem-title"
        brief={
          <>
            <h1 id="problem-title" className="text-[25px] font-bold text-brand">
              Problem brief
            </h1>
            <p className="mt-3 text-[15px]">The problem brief appears here.</p>
          </>
        }
        canvas={
          <div
            id="stage"
            tabIndex={-1}
            className="stage-grid relative min-h-[300px] flex-1 bg-bg p-6 text-quiet"
          >
            <p>The design canvas appears here.</p>
          </div>
        }
        results={
          <>
            <h2 className="text-lg font-bold">Results</h2>
            <p className="mt-2 text-quiet">Run the simulation to see targets, cost and the log.</p>
          </>
        }
      />
    </AppShell>
  );
}
