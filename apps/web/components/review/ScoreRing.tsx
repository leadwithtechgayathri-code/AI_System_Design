"use client";

import { useEffect, useState } from "react";
import { CountUp } from "@/components/results/CountUp";

const R = 58;
const C = 2 * Math.PI * R;
const whole = (v: number) => String(Math.round(v));

/** The score out of 100 as a ring that fills, with the number counting up. */
export function ScoreRing({
  score,
  pass,
  durationMs,
  reduced,
}: {
  score: number;
  pass: boolean;
  durationMs: number;
  reduced: boolean;
}) {
  // Start empty, then fill on the next frame so the transition runs.
  const [shown, setShown] = useState(reduced ? score : 0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(score));
    return () => cancelAnimationFrame(id);
  }, [score]);
  return (
    <svg
      className="lab-ring"
      viewBox="0 0 140 140"
      role="img"
      aria-label={`Score ${score} out of 100`}
    >
      <circle className="lab-ring-track" cx="70" cy="70" r={R} fill="none" strokeWidth="12" />
      <circle
        className={`lab-ring-arc ${pass ? "is-good" : "is-bad"}`}
        cx="70"
        cy="70"
        r={R}
        fill="none"
        strokeWidth="12"
        strokeLinecap="round"
        strokeDasharray={C}
        strokeDashoffset={C * (1 - shown / 100)}
        transform="rotate(-90 70 70)"
        style={{ transition: `stroke-dashoffset ${durationMs}ms ease-out` }}
      />
      <text x="70" y="78" textAnchor="middle" fontSize="36" data-score>
        <CountUp value={score} format={whole} durationMs={durationMs} reduced={reduced} />
      </text>
      <text className="lab-ring-sub" x="70" y="99" textAnchor="middle" fontSize="13">
        out of 100
      </text>
    </svg>
  );
}
