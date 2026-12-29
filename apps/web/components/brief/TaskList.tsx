"use client";

import { useLab } from "@/features/design/LabProvider";
import { countWord } from "@/lib/words";

/** What to do, in order, ticked as the learner goes; the first open one is marked "Next". */
export function TaskList() {
  const { problem, sim, canSubmit, flow, setTab } = useLab();
  const total = problem.requirements.targets.length;
  const met = sim.normal?.targets.filter((t) => t.met).length ?? 0;
  const tasks = [
    {
      title: "Run the design as it is",
      help: "Press Run simulation to see what is wrong before you change anything.",
      done: sim.normal !== null,
    },
    {
      title: "Improve it until every target is met",
      help: `Add, connect or remove components, then run again. ${met} of ${total} targets met so far.`,
      done: canSubmit,
    },
    {
      title: "Submit it for review",
      help: `Explain your choice in a sentence or two. A score of ${problem.pass.passScore} passes.`,
      done: !!flow.review?.result.pass,
    },
  ];
  const next = tasks.findIndex((t) => !t.done);
  return (
    <section aria-labelledby="tasks-title" className="lab-tasks">
      <h2 id="tasks-title">Your {countWord(tasks.length)} steps</h2>
      <ol>
        {tasks.map((t, i) => (
          <li key={t.title} className={t.done ? "is-done" : i === next ? "is-next" : ""}>
            <span className="lab-task-mark" aria-hidden="true">
              {t.done ? "✓" : i + 1}
            </span>
            <span>
              <b>{t.title}</b>
              {t.done && <span className="sr-only"> (done)</span>}
              {i === next && <span className="lab-next">Next</span>}
              {i === next && <span className="lab-task-help">{t.help}</span>}
            </span>
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="lab-btn lab-btn-primary mt-3 w-full justify-center lab-small-only"
        onClick={() => {
          setTab("design");
          window.scrollTo(0, 0);
        }}
      >
        Open the design
      </button>
    </section>
  );
}
