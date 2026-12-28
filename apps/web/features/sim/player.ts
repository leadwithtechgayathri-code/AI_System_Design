"use client";

import type { Trip } from "@lab/sim-engine";
import { NODE } from "@/features/design/board";
import { planPacket, type Packet, type Segment, type Tally, type Timing } from "./schedule";

const SVG = "http://www.w3.org/2000/svg";
/** Animation-only: how long after the last request the run ends, as in the prototype. */
export const TAIL_MS = 1900;
const FLOAT_THROTTLE_MS = 700;

export type PlayOptions = {
  trips: Trip[];
  gapMs: number;
  timing: Timing;
  rippleMs: number;
  vectorId?: string;
  nodes: Map<string, { x: number; y: number; kind: string }>;
  clientId: string;
  onTally(t: Tally): void;
};

/**
 * Plays a run's trips on the canvas: packets along the wires, ripples, floating labels and
 * the model's busy spinner. Drawing is imperative (one SVG redraw per frame), as in the prototype.
 */
export class PacketPlayer {
  private raf = 0;
  private timers: number[] = [];
  private stopped = false;

  constructor(
    private readonly packetLayer: SVGGElement,
    private readonly fxLayer: SVGGElement,
    private readonly root: HTMLElement,
  ) {}

  play(o: PlayOptions): Promise<void> {
    this.stop();
    this.stopped = false;
    const tally: Tally = { sent: 0, answered: 0, hits: 0, failed: 0, latencies: [] };
    const packets: (Packet & { next: number })[] = [];
    const busy = new Map<string, number>();
    const lastRipple = new Map<string, number>();
    const lastFloat = new Map<string, number>();
    const wires = new Map<string, Segment | null>();

    const wire = (a: string, b: string): Segment | null => {
      const key = `${a}>${b}`;
      if (!wires.has(key)) {
        const fwd = this.path(a, b);
        const back = fwd ? null : this.path(b, a);
        const el = fwd ?? back;
        wires.set(
          key,
          el
            ? { key: fwd ? key : `${b}>${a}`, dir: fwd ? 1 : -1, length: el.getTotalLength() }
            : null,
        );
      }
      return wires.get(key)!;
    };

    const ripple = (id: string, tone = "", force = false) => {
      const n = o.nodes.get(id);
      const now = performance.now();
      if (!n || (!force && now - (lastRipple.get(id) ?? 0) < o.rippleMs)) return;
      lastRipple.set(id, now);
      const r = document.createElementNS(SVG, "rect");
      for (const [k, v] of [
        ["x", n.x],
        ["y", n.y],
        ["width", NODE.width],
        ["height", NODE.height],
        ["rx", 12],
      ] as const) {
        r.setAttribute(k, String(v));
      }
      r.setAttribute("class", `lab-ping ${tone}`);
      r.addEventListener("animationend", () => r.remove());
      this.fxLayer.append(r);
    };

    const float = (id: string, text: string, tone: string) => {
      const n = o.nodes.get(id);
      const now = performance.now();
      if (!n || now - (lastFloat.get(id + text) ?? 0) < FLOAT_THROTTLE_MS) return;
      lastFloat.set(id + text, now);
      const t = document.createElementNS(SVG, "text");
      t.setAttribute("x", String(n.x + NODE.width / 2));
      t.setAttribute("y", String(n.y - 8));
      t.setAttribute("text-anchor", "middle");
      t.setAttribute("class", `lab-float ${tone}`);
      t.textContent = text;
      t.addEventListener("animationend", () => t.remove());
      this.fxLayer.append(t);
    };

    const setBusy = (id: string, delta: number) => {
      const count = (busy.get(id) ?? 0) + delta;
      busy.set(id, count);
      this.root.querySelector(`[data-node-id="${id}"]`)?.classList.toggle("is-busy", count > 0);
    };

    const fire = (p: Packet & { next: number }) => {
      const e = p.events[p.next++]!;
      if (e.kind === "busy") setBusy(e.id, e.delta);
      else if (e.kind === "hit") {
        tally.hits++;
        ripple(e.id, "good", true);
        float(e.id, "Cache hit", "good");
      } else if (e.kind === "block") {
        ripple(e.id, "bad", true);
        float(e.id, "Blocked", "good");
      } else if (e.kind === "fail") {
        tally.failed++;
        ripple(e.id, "bad", true);
        float(e.id, o.nodes.get(e.id)?.kind === "llm" ? "No response" : "Dropped", "bad");
      } else if (e.kind === "leak") float(e.id, "Data leaked", "bad");
      else if (e.kind === "answer") {
        tally.answered++;
        tally.latencies.push(e.latencyMs);
        ripple(o.clientId, "good", true);
      } else if (e.kind === "arrive" && (e.phase === "q" || e.phase === "x")) {
        ripple(e.id);
        const kind = o.nodes.get(e.id)?.kind;
        if (kind === "vector") float(e.id, "+ policy text", "brand");
        if (kind === "router") float(e.id, "Routing", "brand");
      }
      o.onTally({ ...tally, latencies: [...tally.latencies] });
    };

    const frame = () => {
      const now = performance.now();
      const out: string[] = [];
      for (const p of packets) {
        while (p.next < p.events.length && p.events[p.next]!.t <= now) fire(p);
        const s = p.steps.find((x) => now >= x.t0 && now < x.t1);
        if (!s || s.kind === "stay") continue;
        const path = this.pathByKey(s.seg.key);
        if (!path) continue;
        const at = (f: number) => {
          const c = Math.max(0, Math.min(1, f));
          return path.getPointAtLength((s.seg.dir > 0 ? c : 1 - c) * s.seg.length);
        };
        const f = (now - s.t0) / (s.t1 - s.t0);
        if (s.kind === "die") {
          const q = at(1);
          out.push(
            `<rect class="lab-pk-fail" x="${(q.x - 6).toFixed(1)}" y="${(q.y - 6).toFixed(1)}" width="12" height="12" opacity="${(1 - f).toFixed(2)}"/>`,
          );
          continue;
        }
        const q = at(f);
        const X = q.x.toFixed(1);
        const Y = q.y.toFixed(1);
        if (s.phase === "q" || s.phase === "x") {
          for (const [k, op, r] of [
            [0.05, 0.35, 4.5],
            [0.1, 0.18, 3.5],
          ] as const) {
            const g = at(f - k * (160 / s.seg.length));
            out.push(
              `<circle class="lab-pk-trail" cx="${g.x.toFixed(1)}" cy="${g.y.toFixed(1)}" r="${r}" opacity="${op}"/>`,
            );
          }
        }
        out.push(
          s.phase === "q"
            ? `<circle class="lab-pk-q" cx="${X}" cy="${Y}" r="6"/>`
            : s.phase === "x"
              ? `<path class="lab-pk-x" d="M${X} ${(q.y - 7).toFixed(1)}l7 7-7 7-7-7z"/>`
              : s.phase === "l"
                ? `<rect class="lab-pk-fail" x="${(q.x - 5).toFixed(1)}" y="${(q.y - 5).toFixed(1)}" width="10" height="10"/>`
                : `<circle class="lab-pk-a" cx="${X}" cy="${Y}" r="5"/>`,
        );
      }
      for (let i = packets.length - 1; i >= 0; i--) {
        const p = packets[i]!;
        if (now >= p.end) {
          while (p.next < p.events.length) fire(p);
          packets.splice(i, 1);
        }
      }
      this.packetLayer.innerHTML = out.join("");
      if (!this.stopped) this.raf = requestAnimationFrame(frame);
    };

    return new Promise((resolve) => {
      o.trips.forEach((trip, i) => {
        this.timers.push(
          window.setTimeout(() => {
            tally.sent++;
            o.onTally({ ...tally, latencies: [...tally.latencies] });
            packets.push({
              ...planPacket(trip, performance.now(), wire, o.timing, o.vectorId),
              next: 0,
            });
          }, i * o.gapMs),
        );
      });
      this.raf = requestAnimationFrame(frame);
      this.timers.push(
        window.setTimeout(
          () => {
            this.stop();
            resolve();
          },
          (o.trips.length - 1) * o.gapMs + TAIL_MS,
        ),
      );
    });
  }

  /** Stops drawing and clears packets and busy spinners. */
  stop() {
    this.stopped = true;
    cancelAnimationFrame(this.raf);
    this.timers.forEach(clearTimeout);
    this.timers = [];
    this.packetLayer.innerHTML = "";
    this.root.querySelectorAll(".is-busy").forEach((n) => n.classList.remove("is-busy"));
  }

  private path(a: string, b: string) {
    return this.pathByKey(`${a}>${b}`);
  }

  private pathByKey(key: string): SVGPathElement | null {
    return this.root.querySelector<SVGPathElement>(
      `.react-flow__edge[data-id="${CSS.escape(key)}"] .lab-wire`,
    );
  }
}
