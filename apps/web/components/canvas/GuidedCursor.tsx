/** The on-screen pointer the guided run moves around (found by id). Decorative. */
export function GuidedCursor() {
  return (
    <div id="guided-cursor" className="lab-cursor" hidden aria-hidden="true">
      <svg viewBox="0 0 24 24" width="26" height="26">
        <path
          d="M4 2l15 9-7 1.5L8.5 20z"
          fill="#1b1d2e"
          stroke="#fff"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
