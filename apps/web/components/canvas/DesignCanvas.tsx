"use client";

import {
  Position,
  ReactFlow,
  ViewportPortal,
  useReactFlow,
  type Edge,
  type NodeHandle,
  type OnNodesChange,
} from "@xyflow/react";
import "@xyflow/react/dist/base.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { BOARD, NODE } from "@/features/design/board";
import { useLab } from "@/features/design/LabProvider";
import { ComponentNode, type ComponentNodeType } from "./ComponentNode";
import { SimLayer } from "./SimLayer";
import { useBoardFit } from "./useBoardFit";
import { WireEdge } from "./WireEdge";
import "./canvas.css";
import "@/components/results/results.css";

const nodeTypes = { component: ComponentNode };
const edgeTypes = { wire: WireEdge };
/** The board; React Flow keeps each whole component inside it (so x ≤ 960 − 160). */
const EXTENT: [[number, number], [number, number]] = [
  [0, 0],
  [BOARD.width, BOARD.height],
];

/** Connection points declared up front, so wires draw on first render (the wire path is our own). */
const HANDLES: NodeHandle[] = [
  { type: "target", position: Position.Left, x: 0, y: NODE.height / 2, width: 1, height: 1 },
  {
    type: "source",
    position: Position.Right,
    x: NODE.width,
    y: NODE.height / 2,
    width: 1,
    height: 1,
  },
];

export const CANVAS_HELP =
  "Tab to a component, press Enter to start a connection, then Enter on another component to finish. Arrow keys move, Delete removes, Escape cancels.";

export function DesignCanvas() {
  const lab = useLab();
  const rf = useReactFlow();
  const stage = useRef<HTMLDivElement>(null);
  const fit = useBoardFit(stage);
  const moved = useRef(false);
  const [pointer, setPointer] = useState<{ from: string; x: number; y: number } | null>(null);
  const { design } = lab.state;
  const { linkFrom, cancelLink } = lab;

  const nodes = useMemo<ComponentNodeType[]>(
    () =>
      design.nodes.map((n) => ({
        id: n.id,
        type: "component",
        position: { x: n.x, y: n.y },
        data: { design: n, isNew: n.id === lab.lastNode },
        width: NODE.width,
        height: NODE.height,
        handles: HANDLES,
        focusable: false,
        selectable: false,
      })),
    [design.nodes, lab.lastNode],
  );
  const edges = useMemo<Edge[]>(
    () => design.edges.map(([a, b]) => ({ id: `${a}>${b}`, source: a, target: b, type: "wire" })),
    [design.edges],
  );

  // A new press forgets the last pointer line, so an old line never flashes up, and remembers
  // whether it began on a component: such a press never counts as a click on the empty canvas.
  const pressOnNode = useRef(false);
  useEffect(() => {
    const down = (e: PointerEvent) => {
      setPointer(null);
      pressOnNode.current = !!(e.target as Element | null)?.closest?.(".react-flow__node");
    };
    window.addEventListener("pointerdown", down, true);
    return () => window.removeEventListener("pointerdown", down, true);
  }, []);

  // Escape cancels a connection from anywhere; the pointer line follows the mouse while linking.
  useEffect(() => {
    if (!linkFrom) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && cancelLink();
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "touch") {
        setPointer({ from: linkFrom, ...rf.screenToFlowPosition({ x: e.clientX, y: e.clientY }) });
      }
    };
    window.addEventListener("keydown", key);
    window.addEventListener("pointermove", move);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointermove", move);
    };
  }, [linkFrom, cancelLink, rf]);

  const onNodesChange: OnNodesChange<ComponentNodeType> = (changes) => {
    for (const c of changes.getByType("position")) {
      if (c.position) {
        moved.current = true;
        lab.dispatch({ type: "dragMove", id: c.id, x: c.position.x, y: c.position.y });
      }
    }
  };

  const source = linkFrom ? design.nodes.find((n) => n.id === linkFrom) : undefined;

  return (
    <div
      id="stage"
      ref={stage}
      tabIndex={-1}
      role="group"
      aria-label="Design canvas"
      aria-describedby="canvas-help"
      className={`lab-stage stage-grid${fit?.narrow ? " is-narrow" : ""}${lab.locked ? " is-locked" : ""}`}
      style={fit?.narrow ? { height: fit.height } : undefined}
    >
      {fit && (
        <div className="lab-board" style={{ width: fit.width, height: fit.height }}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            viewport={{ x: fit.x, y: fit.y, zoom: fit.zoom }}
            minZoom={0.5}
            maxZoom={1.5}
            nodeExtent={EXTENT}
            onNodesChange={onNodesChange}
            onNodeDragStart={() => {
              moved.current = false;
              lab.dispatch({ type: "dragStart" });
            }}
            onNodeDragStop={() => lab.dispatch({ type: "dragEnd", moved: moved.current })}
            nodesDraggable={!lab.locked}
            onNodeClick={(e, node) => {
              // The port, × and size buttons have their own jobs, and the click that follows a tap on
              // a port can land on its own component: only another component's body finishes a link.
              if (linkFrom && node.id !== linkFrom && !(e.target as Element).closest(".nodrag")) {
                lab.finishLink(node.id);
              }
            }}
            onEdgeClick={(_, edge) => !lab.locked && lab.disconnect(edge.source, edge.target)}
            onPaneClick={(e) => {
              // Only a click that starts and ends on the empty canvas cancels a connection.
              if (!pressOnNode.current && !(e.target as Element).closest(".react-flow__node"))
                cancelLink();
            }}
            nodesConnectable={false}
            nodesFocusable={false}
            edgesFocusable={false}
            elementsSelectable={false}
            disableKeyboardA11y
            deleteKeyCode={null}
            selectionKeyCode={null}
            multiSelectionKeyCode={null}
            panOnDrag={false}
            panOnScroll={false}
            zoomOnScroll={false}
            zoomOnPinch={false}
            zoomOnDoubleClick={false}
            preventScrolling={false}
            autoPanOnNodeDrag={false}
            nodeDragThreshold={3}
          >
            <SimLayer />
            {source && pointer?.from === source.id && (
              <ViewportPortal>
                <svg className="lab-link-line" width="1" height="1" aria-hidden="true">
                  <path
                    d={`M${source.x + NODE.width} ${source.y + NODE.height / 2}L${pointer.x} ${pointer.y}`}
                  />
                </svg>
              </ViewportPortal>
            )}
          </ReactFlow>
        </div>
      )}
      <p id="canvas-help" className="sr-only">
        {CANVAS_HELP}
      </p>
      <svg width="0" height="0" aria-hidden="true" className="absolute">
        <defs>
          <marker
            id="lab-arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto"
          >
            <path d="M0 0L10 5L0 10z" className="lab-arrow" />
          </marker>
          <marker
            id="lab-arrow-live"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto"
          >
            <path d="M0 0L10 5L0 10z" className="lab-arrow is-live" />
          </marker>
        </defs>
      </svg>
    </div>
  );
}
