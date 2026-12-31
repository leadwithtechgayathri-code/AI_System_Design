"use client";

import { useId, useState } from "react";

type Version = {
  label: string;
  sees: string;
  answer: string;
  good: boolean;
  verdict: string;
  text: string;
};
type Props = { title: string; intro: string; question: string; versions: Version[]; after: string };

/** The same question answered with different things given to the model. */
export function Answers({ title, intro, question, versions, after }: Props) {
  const id = useId();
  const [seen, setSeen] = useState<number[]>([]);
  const at = seen.at(-1);
  const v = versions[at ?? -1];
  return (
    <section className="lesson-box" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <p>{intro}</p>
      <p className="journey-question">“{question}”</p>
      <div className="compare-options">
        {versions.map((x, i) => (
          <button
            key={x.label}
            type="button"
            className="lesson-btn"
            aria-pressed={at === i}
            onClick={() => setSeen([...seen.filter((s) => s !== i), i])}
          >
            {x.label}
          </button>
        ))}
      </div>
      <div className="answers-panel" role="status">
        {v ? (
          <>
            <p>
              <b>The model sees:</b> {v.sees}
            </p>
            <p className="answers-reply">
              <b>It answers:</b> {v.answer}
            </p>
            <p className={`lesson-feedback ${v.good ? "is-good" : "is-bad"}`}>
              <b>
                {v.good ? "✓" : "✕"} {v.verdict}.
              </b>{" "}
              {v.text}
            </p>
          </>
        ) : (
          <p className="lesson-small">Choose one of the two buttons above.</p>
        )}
      </div>
      {seen.length === versions.length && <p className="lesson-point">{after}</p>}
    </section>
  );
}
