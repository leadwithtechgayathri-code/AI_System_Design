"use client";

import { useLab } from "@/features/design/LabProvider";

const RUN = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M7 5l12 7-12 7z" />
  </svg>
);
const UNDO = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M9 14L4 9l5-5" />
    <path d="M4 9h11a5 5 0 0 1 0 10h-3" />
  </svg>
);
const RESET = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);

/** Canvas actions. Hint and the guided run join in Task 7. */
export function Toolbar() {
  const { undo, reset, sim, locked } = useLab();
  return (
    <div className="lab-tools" role="toolbar" aria-label="Canvas actions">
      <button
        type="button"
        className="lab-btn lab-btn-primary"
        disabled={locked}
        onClick={() => void sim.run()}
      >
        {RUN}
        {sim.running === "normal" ? "Running…" : "Run simulation"}
      </button>
      <span className="lab-sep" aria-hidden="true" />
      <button type="button" className="lab-btn" disabled={locked} onClick={undo}>
        {UNDO}
        Undo
      </button>
      <button type="button" className="lab-btn" disabled={locked} onClick={reset}>
        {RESET}
        Reset
      </button>
    </div>
  );
}
