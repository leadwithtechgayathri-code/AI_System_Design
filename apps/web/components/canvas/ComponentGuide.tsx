"use client";

import { useRef } from "react";
import { componentDef } from "@/features/design/labels";
import { useLab } from "@/features/design/LabProvider";
import { ComponentIcon } from "./icons";

/** "What do these do?": every component of this problem explained in plain words. */
export function ComponentGuide() {
  const { problem, catalogue } = useLab();
  const dialog = useRef<HTMLDialogElement>(null);
  const kinds = [...new Set(problem.palette.map((p) => p.kind))];
  return (
    <>
      <button type="button" className="lab-guide-open" onClick={() => dialog.current?.showModal()}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M9.6 9.4a2.5 2.5 0 1 1 3.5 2.3c-.8.4-1.1.9-1.1 1.8M12 16.6v.4" />
        </svg>
        What do these do?
      </button>
      <dialog ref={dialog} className="lab-dialog lab-guide" aria-labelledby="guide-title">
        <div className="lab-guide-head">
          <h3 id="guide-title">What each component does</h3>
          <button
            type="button"
            className="lab-btn"
            autoFocus
            onClick={() => dialog.current?.close()}
          >
            Close
          </button>
        </div>
        <ul>
          {kinds.map((k) => {
            const c = componentDef(catalogue, k);
            return (
              <li key={k}>
                <span className="lab-node-icon">
                  <ComponentIcon name={c.icon} />
                </span>
                <div>
                  <h4>{c.name}</h4>
                  <p>{c.explain.does}</p>
                  <p>
                    <b>Use it when:</b> {c.explain.useWhen}
                  </p>
                  <p>
                    <b>Watch out:</b> {c.explain.watchOut}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </dialog>
    </>
  );
}
