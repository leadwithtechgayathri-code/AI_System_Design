import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Brief } from "@/components/brief/Brief";
import { AppShell } from "@/components/shell/AppShell";
import { Workspace } from "@/components/shell/Workspace";
import { content, getProblem, levelLabel } from "@/lib/content";

type Props = { params: Promise<{ id: string }> };

/** One static page per file in content/problems: a new problem needs no code. */
export function generateStaticParams() {
  return content().problems.map((p) => ({ id: p.id }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const problem = getProblem((await params).id);
  return { title: problem ? `${problem.title} · AI System Design Lab` : "AI System Design Lab" };
}

export default async function ProblemPage({ params }: Props) {
  const problem = getProblem((await params).id);
  if (!problem) notFound();
  return (
    <AppShell step="brief">
      <Workspace
        briefLabelledBy="problem-title"
        brief={
          <Brief problem={problem} levelLabel={levelLabel(problem.level)} titleId="problem-title" />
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
            <h2 className="text-lg font-bold">Targets</h2>
            <p className="mt-2 text-quiet">Run the simulation to measure your design.</p>
          </>
        }
      />
    </AppShell>
  );
}
