"use client";

import { useEffect, useRef, useState } from "react";
import { useLab } from "@/features/design/LabProvider";

/** Asks for design notes before review. A native modal dialog: focus stays inside, Escape closes. */
export function SubmitDialog() {
  const { flow } = useLab();
  const dialog = useRef<HTMLDialogElement>(null);
  const [notes, setNotes] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (flow.submitOpen && !d.open) d.showModal();
    if (!flow.submitOpen && d.open) d.close();
  }, [flow.submitOpen]);

  return (
    <dialog
      ref={dialog}
      className="lab-dialog"
      aria-labelledby="submit-title"
      onClose={flow.closeSubmit}
    >
      <h3 id="submit-title">Submit for review</h3>
      <p>
        The reviewer reads your design, its simulation results and your notes. Explain your main
        trade-off in a few sentences.
      </p>
      <label className="sr-only" htmlFor="submit-notes">
        Your design notes
      </label>
      <textarea
        id="submit-notes"
        autoFocus
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="For example: I added a semantic cache because most questions repeat..."
      />
      <div className="lab-actions">
        <button
          type="button"
          className="lab-btn lab-btn-primary"
          disabled={sending}
          onClick={async () => {
            setSending(true);
            await flow.submit(notes);
            setSending(false);
          }}
        >
          Send to reviewer
        </button>
        <button type="button" className="lab-btn" onClick={flow.closeSubmit}>
          Keep designing
        </button>
      </div>
    </dialog>
  );
}
