"use client";

import { useState } from "react";
import { ComponentIcon } from "@/components/canvas/icons";

export type JourneyStop = {
  name: string;
  icon: string;
  title: string;
  text: string;
  /** Time spent here, from the component catalogue; 0 when it is not counted. */
  ms: number;
};

type Props = {
  title: string;
  intro: string;
  question: string;
  stops: JourneyStop[];
  after: string;
};

const seconds = (ms: number) =>
  ms > 0 && ms < 100 ? "less than 0.1 s" : `${(ms / 1000).toFixed(1)} s`;

/** Follow one question stop by stop, with the time adding up; ends with where the time went. */
export function Journey({ title, intro, question, stops, after }: Props) {
  // -1: not started.
  const [at, setAt] = useState(-1);
  const stop = stops[at];
  const last = at === stops.length - 1;
  const soFar = stops.slice(0, at + 1).reduce((t, s) => t + s.ms, 0);
  const total = stops.reduce((t, s) => t + s.ms, 0);
  const timed = stops.filter((s) => s.ms > 0);

  return (
    <section className="lesson-box" aria-labelledby="journey-title">
      <h2 id="journey-title">{title}</h2>
      <ol className="journey-track">
        {stops.map((s, i) => (
          <li
            key={i}
            className={i === at ? "is-here" : i < at ? "is-past" : ""}
            aria-current={i === at ? "step" : undefined}
          >
            <span className="journey-icon">
              <ComponentIcon name={s.icon} />
            </span>
            <span className="journey-name">{s.name}</span>
          </li>
        ))}
      </ol>
      <div className={`journey-panel${last ? " is-last" : ""}`} aria-live="polite">
        {stop ? (
          <>
            <h3>{stop.title}</h3>
            <p>{stop.text}</p>
            <p className="journey-time">
              Time so far: <b>{seconds(soFar)}</b>
              {stop.ms > 0 && soFar > stop.ms && ` (${seconds(stop.ms)} here)`}
            </p>
          </>
        ) : (
          <>
            <p>{intro}</p>
            <p className="journey-question">“{question}”</p>
          </>
        )}
      </div>
      {last && (
        <div className="journey-after">
          <h3>Where the {seconds(total)} went</h3>
          <ul>
            {timed.map((s) => (
              <li key={s.name}>
                <span>{s.name}</span>
                <span className="journey-bar" aria-hidden="true">
                  <i style={{ width: `${Math.max(1, (s.ms / total) * 100)}%` }} />
                </span>
                <b>{s.ms < 100 ? "< 0.1 s" : seconds(s.ms)}</b>
              </li>
            ))}
          </ul>
          <p>{after}</p>
          <p className="lesson-small">These times are typical examples, not exact measurements.</p>
        </div>
      )}
      <div className="lesson-actions">
        {!last && (
          <button type="button" className="lesson-btn is-main" onClick={() => setAt(at + 1)}>
            {at < 0 ? "Send the question" : "Next stop"}
          </button>
        )}
        {at > 0 && !last && (
          <button type="button" className="lesson-btn" onClick={() => setAt(at - 1)}>
            Back
          </button>
        )}
        {last && (
          <button type="button" className="lesson-btn" onClick={() => setAt(-1)}>
            Watch it again
          </button>
        )}
        {at >= 0 && (
          <span className="lesson-small">
            Stop {at + 1} of {stops.length}
          </span>
        )}
      </div>
    </section>
  );
}
