"use client";

import type { ComponentKind, LlmTier } from "@lab/content";
import { useReactFlow } from "@xyflow/react";
import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { NODE } from "@/features/design/board";
import { componentDef, paletteLabel } from "@/features/design/labels";
import { useLab } from "@/features/design/LabProvider";
import { ComponentGuide } from "./ComponentGuide";
import { ComponentIcon } from "./icons";

type Kind = Exclude<ComponentKind, "client">;
type Press = { kind: Kind; tier?: LlmTier; x: number; y: number; dragging: boolean };

/** Components to add: click or Enter places one in its slot; dragging drops it at the pointer. */
export function Palette() {
  const lab = useLab();
  const rf = useReactFlow();
  const press = useRef<Press | null>(null);
  const suppressClick = useRef(false);
  const [ghost, setGhost] = useState<{ kind: Kind; tier?: LlmTier; x: number; y: number } | null>(
    null,
  );
  const { add, catalogue } = lab;

  useEffect(() => {
    const move = (e: globalThis.PointerEvent) => {
      const p = press.current;
      if (!p) return;
      if (!p.dragging && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 6) p.dragging = true;
      if (p.dragging) setGhost({ kind: p.kind, tier: p.tier, x: e.clientX, y: e.clientY });
    };
    const up = (e: globalThis.PointerEvent) => {
      const p = press.current;
      press.current = null;
      if (!p?.dragging) return;
      setGhost(null);
      suppressClick.current = true;
      const stage = document.getElementById("stage")?.getBoundingClientRect();
      if (
        stage &&
        e.clientX > stage.left &&
        e.clientX < stage.right &&
        e.clientY > stage.top &&
        e.clientY < stage.bottom
      ) {
        const at = rf.screenToFlowPosition({ x: e.clientX, y: e.clientY });
        add(p.kind, p.tier, { x: at.x - NODE.width / 2, y: at.y - NODE.height / 2 });
      }
    };
    const cancel = () => {
      press.current = null;
      setGhost(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
    };
  }, [add, rf]);

  return (
    <div className="lab-palette" role="group" aria-label="Components to add">
      <span className="lab-palette-label">
        <b>Add a component</b>
        <ComponentGuide />
      </span>
      {lab.problem.palette.map(({ kind, tier }) => {
        const label = paletteLabel(catalogue, kind, tier);
        return (
          <button
            key={`${kind}-${tier ?? ""}`}
            type="button"
            className="lab-pal"
            aria-label={`Add ${label}`}
            title={componentDef(catalogue, kind).explain.does}
            disabled={lab.locked}
            onPointerDown={(e: PointerEvent) => {
              if (e.button === 0)
                press.current = { kind, tier, x: e.clientX, y: e.clientY, dragging: false };
            }}
            onClick={(e: MouseEvent) => {
              if (suppressClick.current) {
                suppressClick.current = false;
                return;
              }
              // detail 0: activated from the keyboard, so move focus to the new component.
              add(kind, tier, undefined, e.detail === 0);
            }}
          >
            <ComponentIcon name={componentDef(catalogue, kind).icon} />
            {label}
          </button>
        );
      })}
      {ghost && (
        <div
          className="lab-ghost"
          style={{ left: ghost.x - NODE.width / 2, top: ghost.y - NODE.height / 2 }}
          aria-hidden="true"
        >
          <span className="lab-node-icon">
            <ComponentIcon name={componentDef(catalogue, ghost.kind).icon} />
          </span>
          <b>{paletteLabel(catalogue, ghost.kind, ghost.tier)}</b>
        </div>
      )}
    </div>
  );
}
