"use client";

import type { Question } from "@lab/content";
import Link from "next/link";
import { useState } from "react";
import { recordPass } from "@/features/review/progress";
import { useProgress } from "@/features/review/useProgress";
import { countWord } from "@/lib/words";
import { nextItem, type PathItem } from "@/lib/path";

type Props = { item: PathItem; path: PathItem[]; questions: Question[]; recap: string[] };

/** The end of a lesson: a quick check with an explanation for every answer, then the next step. */
export function LessonCheck({ item, path, questions, recap }: Props) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const progress = useProgress();
  const right = questions.filter((q, i) => q.options[answers[i] ?? -1]?.correct).length;
  const allRight = right === questions.length;
  const next = nextItem(path, progress, item.id);

  function choose(q: number, option: number) {
    const now = { ...answers, [q]: option };
    setAnswers(now);
    if (questions.every((x, i) => x.options[now[i] ?? -1]?.correct)) {
      recordPass(item.id, item.level, 100);
    }
  }

  return (
    <>
      <section className="lesson-section" aria-labelledby="check-title">
        <h2 id="check-title">Quick check</h2>
        <p>
          {countWord(questions.length).replace(/^./, (c) => c.toUpperCase())} questions. You can try
          as often as you like.
        </p>
        {questions.map((q, i) => {
          const chosen = q.options[answers[i] ?? -1];
          return (
            <fieldset key={q.question} className="check-question">
              <legend>
                {i + 1}. {q.question}
              </legend>
              {q.options.map((o, j) => (
                <label key={o.text} className={answers[i] === j ? "is-chosen" : ""}>
                  <input
                    type="radio"
                    name={`q${i}`}
                    checked={answers[i] === j}
                    onChange={() => choose(i, j)}
                  />
                  {o.text}
                </label>
              ))}
              <p
                role="status"
                className={`lesson-feedback${chosen ? (chosen.correct ? " is-good" : " is-bad") : ""}`}
              >
                {chosen && `${chosen.correct ? "✓" : "✕ Not quite."} ${chosen.why}`}
              </p>
            </fieldset>
          );
        })}
      </section>

      <section className="lesson-end" aria-labelledby="end-title">
        <h2 id="end-title">{allRight ? "✓ Lesson complete" : "What to remember"}</h2>
        <ul>
          {recap.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        {allRight ? (
          <div className="lesson-next">
            {next && (
              <Link href={next.href} className="lesson-btn is-main">
                Next {next.kind} →
              </Link>
            )}
            <p>
              {next
                ? `${next.title}, about ${next.minutes} minutes`
                : "You have finished everything available so far."}
            </p>
          </div>
        ) : (
          <p className="lesson-small">
            Answer the questions above to finish this lesson: {right} of {questions.length} right so
            far.
          </p>
        )}
      </section>
    </>
  );
}
