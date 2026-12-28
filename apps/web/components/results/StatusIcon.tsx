const PATHS = { ok: "M5 12.5l4.5 4.5L19 7.5", no: "M6 6l12 12M18 6L6 18", dot: "M8 12h8" } as const;

/** Icon for status lines; always shown next to a word, never alone. */
export function StatusIcon({ kind }: { kind: keyof typeof PATHS }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="lab-status-icon">
      <path d={PATHS[kind]} />
    </svg>
  );
}

export function WarnIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="lab-status-icon">
      <path d="M12 4l9 16H3z" />
      <path d="M12 10v4M12 17v.5" />
    </svg>
  );
}
