"use client";

import { useLab } from "@/features/design/LabProvider";
import { StatusIcon } from "./StatusIcon";

/** What happened in the last run, line by line, each with an icon and words. */
export function RunLog() {
  const { log } = useLab().sim;
  return (
    <section className="mt-6" aria-labelledby="log-title">
      <h3 id="log-title" className="mb-2 text-base font-bold">
        Run log
      </h3>
      <ul className="lab-log" aria-live="polite">
        {log ? (
          log.map((l, i) => (
            <li key={i} className={`is-${l.tone}`}>
              <StatusIcon kind={l.tone === "ok" ? "ok" : l.tone === "no" ? "no" : "dot"} />
              <span>{l.text}</span>
            </li>
          ))
        ) : (
          <li>
            <StatusIcon kind="dot" />
            <span>Press Run simulation to test the design.</span>
          </li>
        )}
      </ul>
    </section>
  );
}
