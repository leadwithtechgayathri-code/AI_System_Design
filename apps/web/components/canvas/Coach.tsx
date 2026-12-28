"use client";

import { STEPS } from "@/components/shell/steps";
import { useLab } from "@/features/design/LabProvider";

/** Guidance bar: what just happened and what to do next. Announced to screen readers. */
export function Coach() {
  const { message, state } = useLab();
  const index = STEPS.findIndex((s) => s.id === state.step);
  return (
    <div className="lab-coach" role="status" aria-live="polite">
      <span className="lab-coach-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v6M12 7.5v.5" />
        </svg>
      </span>
      <div>
        <small>
          Step {index + 1} of {STEPS.length} · {STEPS[index]!.label}
        </small>
        <b>{message.title}</b>
        {message.text && <p>{message.text}</p>}
      </div>
    </div>
  );
}
