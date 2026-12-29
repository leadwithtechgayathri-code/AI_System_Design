"use client";

import { useState } from "react";

/** "Put these in order": choose the steps one after another; a wrong choice says so and lets you retry. */
export function OrderExercise({
  title,
  intro,
  steps,
}: {
  title: string;
  intro: string;
  steps: string[];
}) {
  const [placed, setPlaced] = useState(0);
  const [wrong, setWrong] = useState<string | null>(null);
  const shown = [...steps].sort();
  const done = placed === steps.length;
  return (
    <section className="lesson-box" aria-labelledby="order-title">
      <h2 id="order-title">{title}</h2>
      <p>{intro}</p>
      <ul className="order-list">
        {shown.map((s) => {
          const position = steps.indexOf(s);
          const isPlaced = position < placed;
          return (
            <li key={s}>
              <button
                type="button"
                className={isPlaced ? "is-placed" : wrong === s ? "is-wrong" : ""}
                disabled={isPlaced}
                onClick={() => {
                  if (position === placed) {
                    setPlaced(placed + 1);
                    setWrong(null);
                  } else setWrong(s);
                }}
              >
                <span className="order-mark" aria-hidden="true">
                  {isPlaced ? position + 1 : ""}
                </span>
                {s}
                {isPlaced && <span className="sr-only"> (step {position + 1})</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <p className={`lesson-feedback${done ? " is-good" : wrong ? " is-bad" : ""}`} role="status">
        {done
          ? "✓ That is the whole trip, in order."
          : wrong
            ? `✕ Not yet. Something has to happen before “${wrong}”.`
            : placed === 0
              ? "What happens first?"
              : `✓ Right. What happens next? ${placed} of ${steps.length} placed.`}
      </p>
    </section>
  );
}
