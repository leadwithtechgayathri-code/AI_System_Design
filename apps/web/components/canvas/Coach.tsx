"use client";

import { STEPS } from "@/components/shell/steps";
import { useLab } from "@/features/design/LabProvider";

/** Guidance bar: what just happened and what to do next. Announced to screen readers. */
export function Coach() {
  const { message, state, flow, canSubmit, guiding, locked, setTab } = useLab();
  const action =
    guiding || locked
      ? null
      : message.action === "hint" && flow.hintsLeft > 0
        ? { label: "Take a hint", run: () => void flow.takeHint() }
        : message.action === "submit" && canSubmit
          ? { label: "Submit for review", run: flow.openSubmit }
          : null;
  const index = STEPS.findIndex((s) => s.id === state.step);
  return (
    <div className="lab-coach" role="status" aria-live="polite">
      <span className="lab-coach-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v6M12 7.5v.5" />
        </svg>
      </span>
      <div className="lab-coach-text">
        <b>{message.title}</b>
        <small>
          Step {index + 1} of {STEPS.length} · {STEPS[index]!.label}
        </small>
        {message.text && <p>{message.text}</p>}
      </div>
      {(action || (message.action && !locked)) && (
        <div className="lab-coach-action">
          {action && (
            <button type="button" className="lab-btn" onClick={action.run}>
              {action.label}
            </button>
          )}
          {message.action && !locked && (
            <button
              type="button"
              className="lab-btn lab-small-only"
              onClick={() => setTab("results")}
            >
              See the results
            </button>
          )}
        </div>
      )}
    </div>
  );
}
