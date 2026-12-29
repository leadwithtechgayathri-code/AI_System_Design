import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Brief } from "@/components/brief/Brief";
import { ProblemWorkspace } from "@/components/canvas/ProblemWorkspace";
import { content, getProblem, learningPath, levelLabel } from "@/lib/content";
import { SITE_NAME } from "@/lib/site";

type Props = { params: Promise<{ id: string }> };

/** One static page per file in content/problems: a new problem needs no code. */
export function generateStaticParams() {
  return content().problems.map((p) => ({ id: p.id }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const problem = getProblem((await params).id);
  return { title: problem ? `${problem.title} · ${SITE_NAME}` : SITE_NAME };
}

export default async function ProblemPage({ params }: Props) {
  const problem = getProblem((await params).id);
  if (!problem) notFound();
  return (
    <ProblemWorkspace
      catalogue={content().catalogue}
      problem={problem}
      path={learningPath()}
      brief={
        <Brief problem={problem} levelLabel={levelLabel(problem.level)} titleId="problem-title" />
      }
    />
  );
}
