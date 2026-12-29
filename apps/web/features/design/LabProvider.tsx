"use client";

import type { Catalogue, ComponentKind, LlmTier, Problem } from "@lab/content";
import { nodeStatuses, type NodeStatus } from "@/features/sim/status";
import { useSimRunner, type SimState } from "@/features/sim/useSimRunner";
import { useReviewFlow, type ReviewFlow } from "@/features/review/useReviewFlow";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useReducer,
  useState,
  type ReactNode,
} from "react";
import { componentDef, nodeLabel, paletteLabel } from "./labels";
import {
  canConnect,
  designReducer,
  initialState,
  type DesignAction,
  type DesignState,
} from "./state";

/** A guidance message; `action` adds a button for the next step. */
export type Message = { title: string; text: string; action?: "hint" | "submit" | "results" };

export const MESSAGES = {
  removed: { title: "Component removed", text: "Use Undo if that was a mistake." },
  disconnected: { title: "Connection removed", text: "Use Undo if that was a mistake." },
  cancelled: { title: "Connection cancelled", text: "" },
  undone: { title: "Undone", text: "The last change was reversed." },
  nothingToUndo: { title: "Nothing to undo", text: "This is the design as it started." },
} as const;

/** Which panel shows on small screens. */
export type Tab = "brief" | "design" | "results";

type Lab = {
  catalogue: Catalogue;
  problem: Problem;
  state: DesignState;
  message: Message;
  /** Source node while a connection is being made. */
  linkFrom: string | null;
  /** Node to focus after the next render: the new component, when added from the keyboard. */
  focusId: string | null;
  /** The connection drawn last, so its wire can animate in. */
  lastEdge: string | null;
  /** The component added last, so it can pop in. */
  lastNode: string | null;
  add(
    kind: Exclude<ComponentKind, "client">,
    tier?: LlmTier,
    at?: { x: number; y: number },
    focus?: boolean,
  ): void;
  startLink(id: string): void;
  /** Connects to `id` from the current source, or from `from` when given (pointer drags). */
  finishLink(id: string, from?: string): void;
  cancelLink(): void;
  remove(id: string): void;
  disconnect(from: string, to: string): void;
  dispatch(action: DesignAction): void;
  undo(): void;
  reset(): void;
  clearFocus(): void;
  /** Simulation runs, results and the live tally. */
  sim: SimState;
  /** Hints, submitting and the review. */
  flow: ReviewFlow;
  /** Whether the current design can be submitted: it met every target and has not changed since. */
  canSubmit: boolean;
  /** True once the design differs from the one the problem starts with. */
  edited: boolean;
  tab: Tab;
  setTab(tab: Tab): void;
  /** Shows a guidance message. */
  say(m: Message): void;
  /** True while the guided run plays. */
  guiding: boolean;
  setGuiding(on: boolean): void;
  /** True while a simulation runs or the guided run plays: editing is locked. */
  locked: boolean;
  /** How a component looks after the last run, while the design is unchanged since. */
  status(id: string): NodeStatus | undefined;
  /** Whether a wire carried requests in the last run (design unchanged since). */
  isLive(from: string, to: string): boolean;
};

const LabContext = createContext<Lab | null>(null);

export function useLab(): Lab {
  const lab = useContext(LabContext);
  if (!lab) throw new Error("useLab must be used inside <LabProvider>");
  return lab;
}

export function LabProvider({
  catalogue,
  problem,
  children,
}: {
  catalogue: Catalogue;
  problem: Problem;
  children: ReactNode;
}) {
  const reducer = useMemo(() => designReducer(problem), [problem]);
  const [state, dispatch] = useReducer(reducer, problem, initialState);
  const [message, setMessage] = useState<Message>(problem.canvas.intro);
  const [linkFrom, setLinkFrom] = useState<string | null>(null);
  const [lastEdge, setLastEdge] = useState<string | null>(null);
  const [focusNew, setFocusNew] = useState(false);

  const onStart = useCallback(() => {
    setLinkFrom(null);
    dispatch({ type: "step", step: "simulate" });
  }, []);
  // Targets still missed: the learner's next job is the design again.
  const onEnd = useCallback(
    (met: boolean) => dispatch({ type: "step", step: met ? "simulate" : "design" }),
    [],
  );
  const sim = useSimRunner({
    catalogue,
    problem,
    design: state.design,
    say: setMessage,
    onStart,
    onEnd,
  });
  const [guiding, setGuiding] = useState(false);
  const [tab, setTab] = useState<Tab>("brief");
  const edited = useMemo(
    () => JSON.stringify(state.design) !== JSON.stringify(problem.canvas.start),
    [state.design, problem],
  );
  const setStep = useCallback(
    (step: "simulate" | "review") => dispatch({ type: "step", step }),
    [],
  );
  const flow = useReviewFlow({ problem, design: state.design, sim, say: setMessage, setStep });
  const current = sim.last && sim.last.design === state.design ? sim.last : null;
  const statuses = useMemo(
    () => (current ? nodeStatuses(current.run, current.design) : null),
    [current],
  );
  const live = useMemo(() => new Set(current?.run.onPath ?? []), [current]);

  const label = useCallback(
    (id: string) => {
      const n = state.design.nodes.find((x) => x.id === id);
      return n ? nodeLabel(catalogue, n) : id;
    },
    [catalogue, state.design.nodes],
  );

  const lab: Lab = {
    catalogue,
    problem,
    state,
    message,
    linkFrom,
    focusId: focusNew ? (state.lastAdded ?? null) : null,
    lastEdge,
    lastNode: state.lastAdded ?? null,
    add(kind, tier, at, focus = false) {
      dispatch({ type: "add", kind, tier, at });
      setLinkFrom(null);
      // The guided run explains its own steps.
      if (!guiding) {
        setMessage({
          title: `${paletteLabel(catalogue, kind, tier)} added`,
          text: `${componentDef(catalogue, kind).explain.does} Connect it: drag from a round port to another component, or press Enter on each.`,
        });
      }
      setFocusNew(focus);
    },
    startLink(id) {
      setLinkFrom(id);
      setMessage({
        title: "Choose where requests go next",
        text: `Connecting from ${label(id)}. Click, tap or press Enter on the target component. Press Escape to cancel.`,
      });
    },
    finishLink(id, from = linkFrom ?? undefined) {
      setLinkFrom(null);
      if (!from) return;
      const d = state.design;
      if (canConnect(d, from, id)) {
        dispatch({ type: "connect", from, to: id });
        setLastEdge(`${from}>${id}`);
        setMessage({
          title: "Connected",
          text: `${label(from)} now sends requests to ${label(id)}.`,
        });
        return;
      }
      const target = d.nodes.find((n) => n.id === id);
      const why =
        from === id
          ? "Choose a different component to send requests to."
          : target?.kind === "client"
            ? "Users start every request; they cannot receive one."
            : `${label(from)} already sends requests to ${label(id)}.`;
      setMessage({ title: "Not connected", text: why });
    },
    cancelLink() {
      if (!linkFrom) return;
      setLinkFrom(null);
      setMessage(MESSAGES.cancelled);
    },
    remove(id) {
      dispatch({ type: "remove", id });
      if (linkFrom === id) setLinkFrom(null);
      setMessage(MESSAGES.removed);
    },
    disconnect(from, to) {
      dispatch({ type: "disconnect", from, to });
      setMessage(MESSAGES.disconnected);
    },
    dispatch,
    undo() {
      setLinkFrom(null);
      setMessage(state.history.length ? MESSAGES.undone : MESSAGES.nothingToUndo);
      dispatch({ type: "undo" });
    },
    reset() {
      setLinkFrom(null);
      sim.clear();
      flow.resetHints();
      dispatch({ type: "reset", start: problem.canvas.start });
      setMessage({ title: "Back to the starting design", text: problem.canvas.resetMessage });
    },
    clearFocus() {
      setFocusNew(false);
    },
    sim,
    flow,
    canSubmit: sim.passed !== null && sim.passed === state.design,
    edited,
    tab,
    setTab,
    say: setMessage,
    guiding,
    setGuiding,
    locked: sim.running !== null || guiding,
    status: (id) => statuses?.get(id),
    isLive: (from, to) => live.has(from) && live.has(to),
  };

  return <LabContext.Provider value={lab}>{children}</LabContext.Provider>;
}
