"use client";

import type { DesignNode } from "@lab/content";
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { componentDef, nodeLabel, nodeSubtitle } from "@/features/design/labels";
import { useLab } from "@/features/design/LabProvider";
import { StatusIcon, WarnIcon } from "@/components/results/StatusIcon";
import { ComponentIcon } from "./icons";

export type ComponentNodeType = Node<{ design: DesignNode; isNew: boolean }, "component">;

const MOVES: Record<string, [number, number]> = {
  ArrowLeft: [-10, 0],
  ArrowRight: [10, 0],
  ArrowUp: [0, -10],
  ArrowDown: [0, 10],
};

/** Finds the component under a pointer position. */
export function nodeAt(x: number, y: number): string | undefined {
  return document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-node-id]")?.dataset.nodeId;
}

export function ComponentNode({ data }: NodeProps<ComponentNodeType>) {
  const lab = useLab();
  const n = data.design;
  const def = componentDef(lab.catalogue, n.kind);
  const label = nodeLabel(lab.catalogue, n);
  const ref = useRef<HTMLDivElement>(null);
  const isSource = lab.linkFrom === n.id;
  const { focusId, clearFocus } = lab;

  useEffect(() => {
    if (focusId === n.id) {
      ref.current?.focus();
      clearFocus();
    }
  }, [focusId, n.id, clearFocus]);

  const status = lab.status(n.id);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.target !== e.currentTarget || lab.locked) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      // Enter again on the source cancels, as in the prototype.
      if (lab.linkFrom === n.id) lab.cancelLink();
      else if (lab.linkFrom) lab.finishLink(n.id);
      else lab.startLink(n.id);
    } else if ((e.key === "Delete" || e.key === "Backspace") && n.kind !== "client") {
      e.preventDefault();
      lab.remove(n.id);
      document.getElementById("stage")?.focus();
    } else if (MOVES[e.key]) {
      e.preventDefault();
      const [dx, dy] = MOVES[e.key]!;
      lab.dispatch({ type: "nudge", id: n.id, dx, dy });
    }
  }

  function onPortDown(e: PointerEvent<HTMLSpanElement>) {
    e.stopPropagation();
    e.preventDefault();
    if (lab.locked) return;
    lab.startLink(n.id);
    const up = (ev: globalThis.PointerEvent) => {
      const target = nodeAt(ev.clientX, ev.clientY);
      // Released on another component: connect. Otherwise wait for a click or tap on the target.
      if (target && target !== n.id) lab.finishLink(target, n.id);
    };
    window.addEventListener("pointerup", up, { once: true });
  }

  return (
    <div
      ref={ref}
      tabIndex={0}
      role="group"
      aria-label={isSource ? `${label}, connecting from here` : label}
      data-node-id={n.id}
      className={`lab-node${isSource ? " is-source" : ""}${data.isNew ? " is-new" : ""}${status ? ` is-${status.tone}` : ""}${status?.heat ? " is-heat" : ""}`}
      onKeyDown={onKeyDown}
    >
      <Handle type="target" position={Position.Left} isConnectable={false} className="lab-handle" />
      <span className="lab-node-icon">
        <ComponentIcon name={def.icon} className="size-[18px]" />
      </span>
      <span className="lab-node-text">
        <b>{def.name}</b>
        {n.kind === "llm" ? (
          <button
            type="button"
            className="nodrag lab-tier"
            disabled={lab.locked}
            aria-label={`${n.tier === "large" ? "Large model" : "Small model"}, switch to ${n.tier === "large" ? "small" : "large"}`}
            onClick={() => lab.dispatch({ type: "toggleTier", id: n.id })}
          >
            {n.tier === "large" ? "Large model" : "Small model"}
          </button>
        ) : (
          <small>{nodeSubtitle(lab.catalogue, lab.problem, n.kind)}</small>
        )}
      </span>
      {n.kind !== "client" && (
        <button
          type="button"
          className="nodrag lab-del"
          aria-label={`Remove ${label}`}
          disabled={lab.locked}
          onClick={() => lab.remove(n.id)}
        >
          ×
        </button>
      )}
      <span
        className="nodrag lab-port"
        aria-hidden="true"
        title="Drag to another component to connect"
        onPointerDown={onPortDown}
      />
      {status?.text && (
        <span className="lab-node-status">
          {status.warn ? <WarnIcon /> : <StatusIcon kind="ok" />}
          {status.text}
        </span>
      )}
      <Handle
        type="source"
        position={Position.Right}
        isConnectable={false}
        className="lab-handle"
      />
    </div>
  );
}
