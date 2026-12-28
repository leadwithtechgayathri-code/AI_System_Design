import type { ComponentKind, Design, DesignNode, LlmTier, Problem } from "@lab/content";
import type { StepId } from "@/components/shell/steps";
import { clampX, clampY } from "./board";

export const HISTORY_LIMIT = 60;

export type DesignState = {
  design: Design;
  /** Earlier designs, newest last, for Undo. */
  history: Design[];
  step: StepId;
  /** Next number for new node ids. */
  seq: number;
  /** Node id while a run of keyboard moves is grouped into one undo step. */
  nudging?: string;
  /** The component added most recently. */
  lastAdded?: string;
};

export type DesignAction =
  | {
      type: "add";
      kind: Exclude<ComponentKind, "client">;
      tier?: LlmTier;
      at?: { x: number; y: number };
    }
  | { type: "connect"; from: string; to: string }
  | { type: "disconnect"; from: string; to: string }
  | { type: "remove"; id: string }
  | { type: "toggleTier"; id: string }
  | { type: "dragStart" }
  | { type: "dragMove"; id: string; x: number; y: number }
  | { type: "dragEnd"; moved: boolean }
  | { type: "nudge"; id: string; dx: number; dy: number }
  | { type: "undo" }
  | { type: "reset"; start: Design }
  | { type: "step"; step: StepId };

export function initialState(problem: Problem): DesignState {
  return { design: structuredClone(problem.canvas.start), history: [], step: "brief", seq: 1 };
}

const node = (d: Design, id: string) => d.nodes.find((n) => n.id === id);

/** Whether a connection may be added: different nodes, both present, not into Users, not a duplicate. */
export function canConnect(d: Design, from: string, to: string): boolean {
  const target = node(d, to);
  return (
    from !== to &&
    node(d, from) !== undefined &&
    target !== undefined &&
    target.kind !== "client" &&
    !d.edges.some(([a, b]) => a === from && b === to)
  );
}

/** Where a new component goes: its palette slot, moved down until it is clear of others. */
export function slotFor(
  problem: Problem,
  d: Design,
  kind: ComponentKind,
  tier?: LlmTier,
): { x: number; y: number } {
  const entry =
    problem.palette.find((p) => p.kind === kind && p.tier === tier) ??
    problem.palette.find((p) => p.kind === kind);
  const [x, start] = entry?.slot ?? [390, 410];
  let y = start;
  for (
    let i = 0;
    i < 8 && d.nodes.some((n) => Math.abs(n.x - x) < 40 && Math.abs(n.y - y) < 40);
    i++
  ) {
    y = (y + 70) % 440;
  }
  return { x: clampX(x), y: clampY(y) };
}

function nextId(d: Design, seq: number): [string, number] {
  let n = seq;
  while (node(d, `n${n}`)) n++;
  return [`n${n}`, n + 1];
}

/** Records the current design for Undo and applies a change. */
function change(state: DesignState, design: Design, extra: Partial<DesignState> = {}): DesignState {
  return {
    ...state,
    history: [...state.history, state.design].slice(-HISTORY_LIMIT),
    design,
    step: state.step === "brief" ? "design" : state.step,
    nudging: undefined,
    ...extra,
  };
}

export function designReducer(problem: Problem) {
  return function reduce(state: DesignState, action: DesignAction): DesignState {
    const d = state.design;
    switch (action.type) {
      case "add": {
        const [id, seq] = nextId(d, state.seq);
        const at = action.at
          ? { x: clampX(action.at.x), y: clampY(action.at.y) }
          : slotFor(problem, d, action.kind, action.tier);
        const n: DesignNode = {
          id,
          kind: action.kind,
          ...(action.kind === "llm" && { tier: action.tier ?? "large" }),
          ...at,
        };
        return change(state, { ...d, nodes: [...d.nodes, n] }, { seq, lastAdded: id });
      }
      case "connect":
        if (!canConnect(d, action.from, action.to)) return state;
        return change(state, { ...d, edges: [...d.edges, [action.from, action.to]] });
      case "disconnect":
        if (!d.edges.some(([a, b]) => a === action.from && b === action.to)) return state;
        return change(state, {
          ...d,
          edges: d.edges.filter(([a, b]) => !(a === action.from && b === action.to)),
        });
      case "remove": {
        const n = node(d, action.id);
        if (!n || n.kind === "client") return state;
        return change(state, {
          nodes: d.nodes.filter((x) => x.id !== action.id),
          edges: d.edges.filter(([a, b]) => a !== action.id && b !== action.id),
        });
      }
      case "toggleTier": {
        const n = node(d, action.id);
        if (!n?.tier) return state;
        const tier: LlmTier = n.tier === "large" ? "small" : "large";
        return change(state, {
          ...d,
          nodes: d.nodes.map((x) => (x.id === action.id ? { ...x, tier } : x)),
        });
      }
      case "dragStart":
        // Saved now so Undo returns to where the drag began; dropped again if nothing moved.
        return {
          ...state,
          history: [...state.history, d].slice(-HISTORY_LIMIT),
          nudging: undefined,
        };
      case "dragMove":
        return {
          ...state,
          design: {
            ...d,
            nodes: d.nodes.map((x) =>
              x.id === action.id ? { ...x, x: clampX(action.x), y: clampY(action.y) } : x,
            ),
          },
        };
      case "dragEnd":
        if (!action.moved) return { ...state, history: state.history.slice(0, -1) };
        return { ...state, step: state.step === "brief" ? "design" : state.step };
      case "nudge": {
        const n = node(d, action.id);
        if (!n) return state;
        const moved = {
          ...d,
          nodes: d.nodes.map((x) =>
            x.id === action.id
              ? { ...x, x: clampX(x.x + action.dx), y: clampY(x.y + action.dy) }
              : x,
          ),
        };
        // A run of arrow presses on one component is one undo step.
        if (state.nudging === action.id) return { ...state, design: moved };
        return change(state, moved, { nudging: action.id });
      }
      case "undo": {
        const previous = state.history.at(-1);
        if (!previous) return state;
        return {
          ...state,
          design: previous,
          history: state.history.slice(0, -1),
          nudging: undefined,
        };
      }
      case "reset":
        return {
          ...state,
          design: structuredClone(action.start),
          history: [],
          step: "design",
          nudging: undefined,
        };
      case "step":
        return { ...state, step: action.step };
    }
  };
}
