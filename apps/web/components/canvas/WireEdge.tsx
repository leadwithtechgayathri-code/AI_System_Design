"use client";

import { useInternalNode, type EdgeProps } from "@xyflow/react";
import { useLab } from "@/features/design/LabProvider";
import { wirePath } from "./curve";

export function WireEdge({ id, source, target }: EdgeProps) {
  const a = useInternalNode(source);
  const b = useInternalNode(target);
  const { lastEdge, isLive, sim } = useLab();
  if (!a || !b) return null;
  const d = wirePath(a.internals.positionAbsolute, b.internals.positionAbsolute);
  const isNew = lastEdge === id;
  const live = isLive(source, target);
  return (
    <>
      <path className="lab-wire-hit" d={d}>
        <title>Click to remove this connection</title>
      </path>
      <path
        className={`lab-wire${isNew ? " is-new" : ""}${live ? " is-live" : ""}`}
        d={d}
        markerEnd={live ? "url(#lab-arrow-live)" : "url(#lab-arrow)"}
        {...(isNew && { pathLength: 1 })}
      />
      {live && sim.running && !sim.reduced && <path className="lab-wire-flow" d={d} />}
    </>
  );
}
