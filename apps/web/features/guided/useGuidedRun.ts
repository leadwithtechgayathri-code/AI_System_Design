"use client";

import type { GuidedStep } from "@lab/content";
import { useReactFlow } from "@xyflow/react";
import { useCallback, useEffect, useRef } from "react";
import { NODE } from "@/features/design/board";
import { paletteLabel } from "@/features/design/labels";
import { useLab } from "@/features/design/LabProvider";

const STOP = Symbol("stop");
type Pt = { x: number; y: number };

const center = (el: Element | null): Pt | null => {
  if (!el) return null;
  el.scrollIntoView({ block: "nearest", inline: "nearest" });
  const r = el.getBoundingClientRect();
  // Hidden (for example in another tab on a phone): nothing to point at.
  if (r.width === 0) return null;
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};
/** The pointer element, rendered by <GuidedCursor>. */
const pointer = () => document.getElementById("guided-cursor");
const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

/** Waits (frame by frame, up to 3 s) until a change has reached the latest state. */
async function until(done: () => boolean) {
  for (let i = 0; i < 180 && !done(); i++) await frame();
}

/**
 * Plays the problem's guided run with an on-screen pointer, as in the prototype: the pointer
 * glides to each control, then the action happens. Stop at any time; reduced motion jumps.
 */
export function useGuidedRun() {
  const lab = useLab();
  const rf = useReactFlow();
  const latest = useRef(lab);
  const stop = useRef(false);
  const at = useRef<Pt>({ x: 0, y: 0 });
  useEffect(() => {
    latest.current = lab;
  });

  const wait = useCallback((ms: number) => {
    return new Promise<void>((resolve, reject) => {
      const t = setTimeout(() => (stop.current ? reject(STOP) : resolve()), ms);
      if (stop.current) {
        clearTimeout(t);
        reject(STOP);
      }
    });
  }, []);

  const glide = useCallback(
    async (to: Pt | null, ms: number, onStep?: (p: Pt, e: number) => void) => {
      const el = pointer();
      if (!el || !to) return;
      el.hidden = false;
      const from = at.current;
      if (latest.current.sim.reduced) {
        el.style.transform = `translate(${to.x}px, ${to.y}px)`;
        onStep?.(to, 1);
      } else {
        const t0 = performance.now();
        await new Promise<void>((done) => {
          const tick = () => {
            const k = Math.min(1, (performance.now() - t0) / ms);
            const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
            const p = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e };
            el.style.transform = `translate(${p.x}px, ${p.y}px)`;
            onStep?.(p, e);
            if (k < 1) requestAnimationFrame(tick);
            else done();
          };
          tick();
        });
      }
      at.current = to;
      if (stop.current) throw STOP;
    },
    [],
  );

  const press = useCallback(
    async (selector: string) => {
      const el = document.querySelector(selector);
      await glide(center(el), 600);
      el?.classList.add("lab-pressed");
      setTimeout(() => el?.classList.remove("lab-pressed"), 400);
      await wait(150);
    },
    [glide, wait],
  );

  const play = useCallback(async () => {
    const steps = lab.problem.guidedRun?.steps ?? [];
    const names = new Map<string, string>();
    const id = (name: string) => names.get(name) ?? name;
    const screen = (x: number, y: number) => rf.flowToScreenPosition({ x, y });

    const step = async (s: GuidedStep) => {
      const l = latest.current;
      if (s.do === "say") l.say({ title: s.title, text: s.text });
      if (s.do === "run") {
        await press(
          s.scenario === "normal" ? ".lab-tools .lab-btn-primary" : `[data-stress="${s.scenario}"]`,
        );
        await latest.current.sim.run(s.scenario);
      }
      if (s.do === "add") {
        const label = paletteLabel(l.catalogue, s.kind, s.tier);
        const button = document.querySelector(`[aria-label="Add ${label}"]`);
        const from = center(button);
        await glide(from, 650);
        const ghost = document.createElement("div");
        ghost.className = "lab-ghost";
        ghost.textContent = label;
        document.body.append(ghost);
        try {
          const target = screen(s.at[0] + NODE.width / 2, s.at[1] + NODE.height / 2);
          await glide(target, 900, (p) => {
            ghost.style.left = `${p.x - NODE.width / 2}px`;
            ghost.style.top = `${p.y - NODE.height / 2}px`;
          });
        } finally {
          ghost.remove();
        }
        const before = l.state.design.nodes.length;
        l.add(s.kind, s.tier, { x: s.at[0], y: s.at[1] });
        await until(() => latest.current.state.design.nodes.length > before);
        names.set(s.as, latest.current.state.lastAdded!);
      }
      if (s.do === "connect") {
        await glide(
          center(document.querySelector(`[data-node-id="${id(s.from)}"] .lab-port`)),
          550,
        );
        await wait(150);
        await glide(center(document.querySelector(`[data-node-id="${id(s.to)}"]`)), 750);
        l.dispatch({ type: "connect", from: id(s.from), to: id(s.to) });
        await until(() =>
          latest.current.state.design.edges.some(([a, b]) => a === id(s.from) && b === id(s.to)),
        );
      }
      if (s.do === "disconnect") {
        await glide(
          center(
            document.querySelector(
              `.react-flow__edge[data-id="${id(s.from)}>${id(s.to)}"] .lab-wire`,
            ),
          ),
          600,
        );
        await wait(300);
        l.dispatch({ type: "disconnect", from: id(s.from), to: id(s.to) });
        await until(
          () =>
            !latest.current.state.design.edges.some(([a, b]) => a === id(s.from) && b === id(s.to)),
        );
      }
      if (s.do === "move") {
        const n = l.state.design.nodes.find((x) => x.id === id(s.node))!;
        l.dispatch({ type: "dragStart" });
        const from = { x: n.x, y: n.y };
        await glide(screen(s.to[0] + NODE.width / 2, s.to[1] + NODE.height / 2), 600, (_, e) =>
          latest.current.dispatch({
            type: "dragMove",
            id: n.id,
            x: from.x + (s.to[0] - from.x) * e,
            y: from.y + (s.to[1] - from.y) * e,
          }),
        );
        l.dispatch({ type: "dragEnd", moved: true });
        await until(() => {
          const m = latest.current.state.design.nodes.find((x) => x.id === n.id)!;
          return m.x === s.to[0] && m.y === s.to[1];
        });
      }
      if (s.do === "setTier") {
        const node = id(s.node);
        const tier = () => latest.current.state.design.nodes.find((x) => x.id === node)?.tier;
        await press(`[data-node-id="${node}"] .lab-tier`);
        if (tier() !== s.tier) latest.current.dispatch({ type: "toggleTier", id: node });
        await until(() => tier() === s.tier);
      }
      if (s.do === "submit") {
        await press(".lab-results-submit");
        await latest.current.flow.submit(s.notes);
        return;
      }
      await frame();
      if ("waitMs" in s && s.waitMs) await wait(s.waitMs);
    };

    stop.current = false;
    lab.flow.backToDesign();
    lab.reset();
    lab.setGuiding(true);
    lab.setTab("design");
    at.current = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    try {
      await frame();
      for (const s of steps) await step(s);
    } catch (e) {
      if (e !== STOP) throw e;
      latest.current.say({
        title: "Guided run stopped",
        text: "Carry on from here, or press Reset to start the problem yourself.",
      });
    } finally {
      const el = pointer();
      if (el) el.hidden = true;
      latest.current.setGuiding(false);
    }
  }, [lab, rf, glide, press, wait]);

  const toggle = useCallback(() => {
    if (latest.current.guiding) stop.current = true;
    else void play();
  }, [play]);

  return { toggle, available: (lab.problem.guidedRun?.steps.length ?? 0) > 0 };
}
