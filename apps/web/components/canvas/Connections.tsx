"use client";

import { useRef } from "react";
import { nodeLabel } from "@/features/design/labels";
import { useLab } from "@/features/design/LabProvider";

/** Every connection with a Remove button: the way to delete wires without a pointer. */
export function Connections() {
  const lab = useLab();
  const list = useRef<HTMLUListElement>(null);
  const { nodes, edges } = lab.state.design;
  const label = (id: string) => {
    const n = nodes.find((x) => x.id === id);
    return n ? nodeLabel(lab.catalogue, n) : id;
  };
  return (
    <section className="mt-6" aria-labelledby="connections-title">
      <h3 id="connections-title" className="mb-2 text-base font-bold">
        Connections
      </h3>
      <ul ref={list} tabIndex={-1} className="lab-conns">
        {edges.length === 0 && <li>No connections yet</li>}
        {edges.map(([a, b], i) => (
          <li key={`${a}>${b}`}>
            <span>
              {label(a)} → {label(b)}
            </span>
            <button
              type="button"
              className="lab-btn lab-btn-small"
              disabled={lab.locked}
              aria-label={`Remove connection from ${label(a)} to ${label(b)}`}
              onClick={() => {
                lab.disconnect(a, b);
                // Keep keyboard focus in the list: on the next Remove button, or the list itself.
                requestAnimationFrame(() => {
                  const buttons = list.current?.querySelectorAll("button");
                  (buttons?.[Math.min(i, buttons.length - 1)] ?? list.current)?.focus();
                });
              }}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
