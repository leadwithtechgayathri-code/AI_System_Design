"use client";

import { useLab } from "@/features/design/LabProvider";

const RUN = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M7 5l12 7-12 7z" />
  </svg>
);
const HINT = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />
  </svg>
);
const GUIDE = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M10 8.5l5 3.5-5 3.5z" />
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

/** Canvas actions: run, hint, undo, reset and the guided run. */
export function Toolbar({ onGuide }: { onGuide?: () => void }) {
  const { undo, reset, sim, locked, flow, guiding } = useLab();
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
      <button
        type="button"
        className="lab-btn"
        disabled={locked || flow.hintsLeft === 0}
        onClick={() => void flow.takeHint()}
      >
        {HINT}
        Hint ({flow.hintsLeft} left)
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
      {onGuide && (
        <button
          type="button"
          className="lab-btn ml-auto"
          aria-pressed={guiding}
          disabled={sim.running !== null && !guiding}
          onClick={onGuide}
        >
          {GUIDE}
          {guiding ? "Stop the guided run" : "Watch a guided run"}
        </button>
      )}
    </div>
  );
}
