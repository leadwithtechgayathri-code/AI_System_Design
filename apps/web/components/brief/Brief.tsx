import type { Problem } from "@lab/content";
import Link from "next/link";
import { TaskList } from "./TaskList";
import { countWord } from "@/lib/words";

type Props = { problem: Problem; levelLabel: string; titleId: string };

function Section({ title, items }: { title: string; items: string[] }) {
  return (
    <>
      <h2 className="mt-5 mb-1.5 text-[15px] font-bold text-brand">{title}</h2>
      <ul className="m-0 list-disc pl-5 marker:text-brand">
        {items.map((item) => (
          <li key={item} className="mb-1.5 text-[15px]">
            {item}
          </li>
        ))}
      </ul>
    </>
  );
}

const tag = "rounded-full border px-2.5 py-0.5 text-[13px] font-medium";

export function Brief({ problem, levelLabel, titleId }: Props) {
  const targets = problem.requirements.targets.length;
  return (
    <>
      <Link
        href="/#path"
        className="-mt-2 mb-1 inline-flex min-h-11 items-center text-sm font-medium text-brand underline-offset-4 hover:underline"
      >
        ← All problems
      </Link>
      <h1 id={titleId} className="text-[25px] font-bold text-brand">
        {problem.title}
      </h1>
      <ul aria-label="About this problem" className="mt-2.5 mb-3.5 flex flex-wrap gap-1.5 p-0">
        <li className={`${tag} border-brand bg-brand text-on-brand`}>{levelLabel}</li>
        <li className={`${tag} border-line bg-surface text-quiet`}>{problem.type}</li>
        <li className={`${tag} border-line bg-surface text-quiet`}>About {problem.minutes} min</li>
      </ul>
      <p className="text-[15px]">{problem.scenario}</p>

      <TaskList />

      <Section title="Requirements" items={problem.requirements.functional} />
      <Section title="Constraints" items={problem.constraints} />

      <h2 className="mt-5 mb-1.5 text-[15px] font-bold text-brand">Pass condition</h2>
      <p className="m-0 text-[15px]">
        Meet all {countWord(targets)} targets in the results panel, then submit for review. A score
        of {problem.pass.passScore} passes.
      </p>

      <details className="mt-[18px] rounded-card border border-line bg-surface px-3.5 py-2.5">
        <summary className="min-h-7 cursor-pointer text-[15px] font-semibold">
          How an engineer thinks
        </summary>
        <ul className="mt-2 mb-0 list-disc pl-5 marker:text-brand">
          {problem.engineerThinks.map((q) => (
            <li key={q} className="mb-1.5 text-[15px]">
              {q}
            </li>
          ))}
        </ul>
      </details>

      <p className="mt-[18px] border-t border-line pt-3 text-[13px] text-quiet">
        Costs, latencies and scores are simulated approximations for teaching.
      </p>
    </>
  );
}
