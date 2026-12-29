const BOXES = [
  [4, 50, "Users", "1,000 a day"],
  [168, 50, "App server", "Your code"],
  [332, 50, "AI model", "Writes answers"],
  [168, 160, "Cache", "Saved answers"],
] as const;

/** A small picture of what learners do: a design with traffic and its result. Decorative. */
export function HeroDiagram() {
  return (
    <svg viewBox="0 0 460 310" aria-hidden="true" className="home-diagram">
      <path d="M128 76H168M230 102V160M292 186C394 186 394 140 394 102" className="hd-wire" />
      <path d="M292 76H332" className="hd-wire is-off" />
      {BOXES.map(([x, y, name, sub]) => (
        <g key={name}>
          <rect x={x} y={y} width="124" height="52" rx="10" className="hd-box" />
          <text x={x + 14} y={y + 23} className="hd-name">
            {name}
          </text>
          <text x={x + 14} y={y + 40} className="hd-sub">
            {sub}
          </text>
        </g>
      ))}
      <circle cx="148" cy="76" r="5" className="hd-q" />
      <circle cx="230" cy="131" r="5" className="hd-q" />
      <circle cx="392.3" cy="131" r="5" className="hd-a" />
      <rect x="4" y="244" width="452" height="56" rx="12" className="hd-box" />
      <text x="20" y="267" className="hd-sub">
        Average response
      </text>
      <text x="20" y="286" className="hd-name">
        3.7 s → 0.8 s
      </text>
      <rect x="370" y="259" width="70" height="26" rx="13" className="hd-pill" />
      <text x="405" y="276.5" textAnchor="middle" className="hd-met">
        ✓ Met
      </text>
    </svg>
  );
}
