"use client";

import { useLab } from "@/features/design/LabProvider";

/** Opens the submit dialog once the current design meets every target. */
export function SubmitButton() {
  const { canSubmit, locked, flow } = useLab();
  return (
    <div className="mt-4">
      <button
        type="button"
        className="lab-btn lab-btn-primary lab-results-submit w-full justify-center"
        disabled={!canSubmit || locked}
        aria-describedby="submit-help"
        onClick={flow.openSubmit}
      >
        Submit for review
      </button>
      <p id="submit-help" className="mt-1.5 text-[13px] text-quiet">
        {canSubmit ? "Your design meets every target." : "Meet every target in a run to submit."}
      </p>
    </div>
  );
}
