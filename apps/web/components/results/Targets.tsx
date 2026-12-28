"use client";

import type { Target } from "@lab/content";
import { inr, percent, seconds } from "@lab/sim-engine";
import { useLab } from "@/features/design/LabProvider";
import { CountUp } from "./CountUp";
import { StatusIcon } from "./StatusIcon";

const FORMAT: Record<Target["format"], (v: number) => string> = {
  seconds,
  inr,
  percent,
  text: (v) => String(v),
};

/** The problem's targets: value, bar with the target marker, and a Met / Missed badge. */
export function Targets() {
  const { problem, catalogue, sim } = useLab();
  const results = sim.normal?.targets;
  const [countUp] = catalogue.animation.countUpMs;
  return (
    <div aria-live="polite" aria-busy={sim.running !== null}>
      {problem.requirements.targets.map((t) => {
        const r = results?.find((x) => x.id === t.id);
        const marker =
          t.bar.kind === "linear" ? (t.bar.marker ?? Number(t.value) / t.bar.max) : t.bar.marker;
        return (
          <div key={t.id} className="lab-target" data-target={t.id}>
            <div className="lab-target-row">
              <span className="lab-target-label">{t.label}</span>
              <span className="lab-target-value" data-value>
                {r ? (
                  <CountUp
                    value={r.value}
                    format={FORMAT[t.format]}
                    durationMs={countUp}
                    reduced={sim.reduced}
                  />
                ) : (
                  "–"
                )}
              </span>
            </div>
            <div className="lab-bar" aria-hidden="true">
              <i
                className={r ? (r.met ? "is-good" : "is-bad") : ""}
                style={{ width: `${(r?.fill ?? 0) * 100}%` }}
              />
              <em style={{ left: `${marker * 100}%` }} />
            </div>
            <div className="lab-target-row2">
              <span>{t.targetText}</span>
              <span className={`lab-badge${r ? (r.met ? " is-good" : " is-bad") : ""}`} data-badge>
                <StatusIcon kind={r ? (r.met ? "ok" : "no") : "dot"} />
                {r ? (r.met ? "Met" : "Missed") : "Not run"}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
