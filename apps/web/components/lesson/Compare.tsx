"use client";

import { useId, useState } from "react";

export type CompareBar = { label: string; text: string; value: number; display: string };

type Props = {
  title: string;
  intro: string;
  /** What the bars show, such as "Monthly bill". */
  label: string;
  base: CompareBar;
  options: CompareBar[];
  after: string;
};

/** Try each change and see its effect as a bar next to the starting point. */
export function Compare({ title, intro, label, base, options, after }: Props) {
  const id = useId();
  const [tried, setTried] = useState<number[]>([]);
  const max = Math.max(base.value, ...options.map((o) => o.value));
  const latest = options[tried.at(-1) ?? -1] ?? base;
  const rows = [base, ...options.filter((_, i) => tried.includes(i))];

  return (
    <section className="lesson-box" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <p>{intro}</p>
      <div className="compare-options">
        {options.map((o, i) => (
          <button
            key={o.label}
            type="button"
            className="lesson-btn"
            aria-pressed={latest === o}
            onClick={() => setTried([...tried.filter((t) => t !== i), i])}
          >
            {tried.includes(i) && <span aria-hidden="true">✓&nbsp;</span>}
            {o.label}
          </button>
        ))}
      </div>
      <h3 className="compare-label">{label}</h3>
      <ul className="compare-bars">
        {rows.map((r) => (
          <li key={r.label} className={r === latest ? "is-latest" : ""}>
            <span>{r.label}</span>
            <b>{r.display}</b>
            <span className="journey-bar" aria-hidden="true">
              <i style={{ width: `${Math.max(1, (r.value / max) * 100)}%` }} />
            </span>
          </li>
        ))}
      </ul>
      <p className="compare-text" role="status">
        <b>{latest.label}:</b> {latest.text}
      </p>
      {tried.length === options.length ? (
        <p className="lesson-point">{after}</p>
      ) : (
        <p className="lesson-small">
          {tried.length} of {options.length} tried
        </p>
      )}
      <p className="lesson-small">Approximate numbers from this lab’s simulation.</p>
    </section>
  );
}
