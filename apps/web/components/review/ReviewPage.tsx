"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { StatusIcon } from "@/components/results/StatusIcon";
import { useLab } from "@/features/design/LabProvider";
import { sessionProgress } from "@/features/review/progress";
import { countWord } from "@/lib/words";
import { ScoreRing } from "./ScoreRing";
import "./review.css";

/** A score bar: green from 70%, red below. `neutral` (progress) is always green. */
function Bar({ share, neutral = false }: { share: number; neutral?: boolean }) {
  return (
    <div className="lab-bar" aria-hidden="true">
      <i
        className={neutral || share >= 0.7 ? "is-good" : "is-bad"}
        style={{ width: `${Math.min(1, share) * 100}%` }}
      />
    </div>
  );
}

/** The design review, as in the prototype: score, dimensions, feedback, follow-up, reference and progress. */
export function ReviewPage({
  levels,
}: {
  levels: { id: string; name: string; pass: { problems: number; of: number } }[];
}) {
  const lab = useLab();
  const { problem, catalogue, flow, sim } = lab;
  const heading = useRef<HTMLHeadingElement>(null);
  // Re-render when a problem is passed elsewhere in the session.
  useSyncExternalStore(sessionProgress.subscribe, sessionProgress.version, sessionProgress.version);
  // Next frame: closing the submit dialog first returns focus to its opener.
  useEffect(() => {
    const id = requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(id);
  }, []);
  if (!flow.review) return null;

  const { result: r, notes } = flow.review;
  const level = levels.find((l) => l.id === problem.level)!;
  const passedHere = sessionProgress.passedIn(level.id);
  const next = levels[levels.indexOf(level) + 1];
  const rubricShare = Math.round(
    problem.pass.rubricWeight * problem.rubric.reduce((t, d) => t + d.max, 0),
  );
  const stressCount = problem.simulation.stressTests.length;
  const durationMs = catalogue.animation.countUpMs[1];

  return (
    <main id="main" className="lab-review" aria-labelledby="review-title">
      <div className="lab-review-wrap">
        <section className="lab-review-head">
          <ScoreRing score={r.score} pass={r.pass} durationMs={durationMs} reduced={sim.reduced} />
          <div>
            <h2 id="review-title" ref={heading} tabIndex={-1}>
              {r.headline}
            </h2>
            <p>
              {r.targetsMet} of {r.targetsTotal} targets met in simulation (
              {problem.pass.targetsWeight}% of the score). The reviewer scored the design on{" "}
              {countWord(r.dimensions.length)} dimensions ({rubricShare}%) and ran all{" "}
              {countWord(stressCount)} stress tests.{" "}
              {r.pass
                ? "This problem counts towards your level."
                : `You need ${problem.pass.passScore} to pass.`}
            </p>
          </div>
        </section>

        <div className="lab-review-grid">
          <section className="lab-card" aria-labelledby="dims-title">
            <h3 id="dims-title">Score by dimension</h3>
            {r.dimensions.map((d) => (
              <div key={d.id} className="lab-dim" data-dimension={d.id}>
                <span>{d.label}</span>
                <b>
                  {Math.round(d.points)} / {d.max}
                </b>
                <Bar share={d.points / d.max} />
              </div>
            ))}
            <h3 className="mt-6">
              {level.id} {level.name} progress
            </h3>
            <div className="lab-dim">
              <span>Problems passed</span>
              <b data-progress>
                {passedHere} / {level.pass.of}
              </b>
              <Bar share={passedHere / level.pass.of} neutral />
            </div>
            <p className="mt-1.5 text-sm text-quiet">
              Pass {level.pass.problems} problems and the capstone to reach{" "}
              {next ? `${next.id} ${next.name}` : "the top level"}.
            </p>
          </section>

          <section className="lab-card lab-feedback" aria-labelledby="feedback-title">
            <h3 id="feedback-title">Reviewer feedback</h3>
            <h4 className="is-good">
              <StatusIcon kind="ok" />
              What works
            </h4>
            <ul>
              {r.works.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <h4 className="is-bad">
              <StatusIcon kind="no" />
              Gaps
            </h4>
            <ul>
              {r.gaps.length ? r.gaps.map((t) => <li key={t}>{t}</li>) : <li>No gaps found.</li>}
            </ul>
            <h4 className="is-brand">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="lab-status-icon">
                <path d="M12 5v14M5 12h14" />
              </svg>
              What a senior engineer would add
            </h4>
            <ul>
              {r.senior.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            {notes && (
              <>
                <h4>Your notes</h4>
                <p className="text-[15px] text-quiet">{notes}</p>
              </>
            )}
            {r.followUp && (
              <div className="lab-followup">
                <p>
                  <b>Follow-up question</b>
                  <br />
                  {r.followUp}
                </p>
                <label className="sr-only" htmlFor="followup-answer">
                  Your answer to the follow-up question
                </label>
                <textarea
                  id="followup-answer"
                  placeholder="Answer as you would in a design review"
                />
              </div>
            )}
          </section>
        </div>

        <section className="lab-card mt-6" aria-labelledby="reference-title">
          <h3 id="reference-title">Your design and the reference design</h3>
          <div className="overflow-x-auto">
            <table className="lab-table">
              <thead>
                <tr>
                  <th scope="col">Component</th>
                  <th scope="col">Reference</th>
                  <th scope="col">Yours</th>
                </tr>
              </thead>
              <tbody>
                {r.reference.map((row) => (
                  <tr key={row.label}>
                    <td>{row.label}</td>
                    <td className="is-good">{row.reference}</td>
                    <td
                      className={row.included === null ? "" : row.included ? "is-good" : "is-bad"}
                    >
                      {row.yours}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[15px] text-quiet">{r.referenceNote}</p>
        </section>

        <div className="lab-actions mt-6">
          <button type="button" className="lab-btn lab-btn-primary" onClick={flow.backToDesign}>
            Back to the design
          </button>
          <button
            type="button"
            className="lab-btn"
            onClick={() => {
              flow.backToDesign();
              lab.reset();
            }}
          >
            Try the problem again
          </button>
        </div>
        <p className="mt-4 border-t border-line pt-3 text-[13px] text-quiet">
          This review is rule-based and scored against a fixed rubric. Simulated numbers are
          approximations for teaching.
        </p>
      </div>
    </main>
  );
}
