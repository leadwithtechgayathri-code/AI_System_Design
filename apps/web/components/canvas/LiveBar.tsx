"use client";

import { useLab } from "@/features/design/LabProvider";

const W = 160;
const H = 34;
const MAX_S = 5;

/** Counters and the response-time chart of the current or last run. Decorative: results are announced elsewhere. */
export function LiveBar() {
  const { sim, problem } = useLab();
  const { sent, answered, hits, failed, latencies } = sim.tally;
  const avgTarget = problem.requirements.targets.find((t) => t.metric === "avg");
  const targetS = avgTarget && typeof avgTarget.value === "number" ? avgTarget.value / 1000 : 2;
  const points = latencies.slice(-40).map((ms) => ms / 1000);
  const x = (i: number) => (points.length < 2 ? 0 : (i / 39) * W);
  const y = (s: number) => H - 3 - (Math.min(s, MAX_S) / MAX_S) * (H - 6);
  const line = points.map((s, i) => `${x(i).toFixed(1)},${y(s).toFixed(1)}`).join(" ");

  return (
    <div className="lab-live" aria-hidden="true">
      <div className="lab-legend">
        <span>
          <svg viewBox="0 0 12 12">
            <circle className="lab-pk-q" cx="6" cy="6" r="5" />
          </svg>
          Question
        </span>
        <span>
          <svg viewBox="0 0 12 12">
            <circle className="lab-pk-a" cx="6" cy="6" r="4" />
          </svg>
          Answer
        </span>
        <span>
          <svg viewBox="0 0 12 12">
            <rect className="lab-pk-fail" x="1" y="1" width="10" height="10" />
          </svg>
          Failed
        </span>
        <span>
          <svg viewBox="0 0 12 12">
            <path className="lab-pk-x" d="M6 0l6 6-6 6-6-6z" />
          </svg>
          Attack
        </span>
      </div>
      <div className="lab-counts">
        <span>
          <b data-count="sent">{sent}</b> sent
        </span>
        <span>
          <b data-count="answered">{answered}</b> answered
        </span>
        <span className="is-good">
          <b data-count="hits">{hits}</b> cache hits
        </span>
        <span className="is-bad">
          <b data-count="failed">{failed}</b> failed
        </span>
      </div>
      <div className="lab-spark">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
          <line className="lab-spark-target" x1="0" x2={W} y1={y(targetS)} y2={y(targetS)} />
          {points.length > 1 && (
            <>
              <polygon
                className="lab-spark-area"
                points={`0,${H} ${line} ${x(points.length - 1).toFixed(1)},${H}`}
              />
              <polyline className="lab-spark-line" points={line} />
            </>
          )}
        </svg>
        <small>Response time · dashed = {targetS} s target</small>
      </div>
    </div>
  );
}
