import type { Trip } from "@lab/sim-engine";

/** Packet phase: question, attack, answer, leaked data going back. */
export type Phase = "q" | "x" | "a" | "l";

export type Segment = { key: string; dir: 1 | -1; length: number };

export type Step =
  | { kind: "move"; seg: Segment; phase: Phase; t0: number; t1: number }
  | { kind: "stay"; t0: number; t1: number }
  | { kind: "die"; seg: Segment; t0: number; t1: number };

export type PacketEvent =
  | { t: number; kind: "arrive"; id: string; phase: Phase }
  | { t: number; kind: "busy"; id: string; delta: 1 | -1 }
  | { t: number; kind: "hit" | "fail" | "block" | "leak"; id: string }
  | { t: number; kind: "answer"; latencyMs: number; hit: boolean };

export type Packet = { steps: Step[]; events: PacketEvent[]; end: number };

export type Timing = {
  /** px per ms along the wire. */
  speed: number;
  dwellMs: { small: number; large: number };
  sideTripMs: number;
};

/** Animation-only pauses from the prototype (not simulation numbers). */
export const HIT_PAUSE_MS = 140;
export const FADE_MS = 500;

/**
 * Turns one engine trip into timed moves along wires and the events that fire on the way,
 * as the prototype's spawn() does. `wire(a, b)` gives the wire between two nodes, in either
 * direction, or null.
 */
export function planPacket(
  trip: Trip,
  start: number,
  wire: (a: string, b: string) => Segment | null,
  timing: Timing,
  vectorId?: string,
): Packet {
  const steps: Step[] = [];
  const events: PacketEvent[] = [];
  let t = start;
  let lastSeg: Segment | null = null;

  const go = (seq: string[], phase: Phase) => {
    for (let i = 1; i < seq.length; i++) {
      const seg = wire(seq[i - 1]!, seq[i]!);
      if (!seg) continue;
      const d = seg.length / timing.speed;
      steps.push({ kind: "move", seg, phase, t0: t, t1: t + d });
      lastSeg = seg;
      t += d;
      events.push({ t, kind: "arrive", id: seq[i]!, phase });
      if (seq[i] === vectorId && phase === "q") {
        steps.push({ kind: "stay", t0: t, t1: t + timing.sideTripMs });
        t += timing.sideTripMs;
      }
    }
  };

  go(trip.path, trip.evil ? "x" : "q");
  const last = trip.path[trip.path.length - 1]!;

  if (trip.end === "ok" || trip.end === "leak") {
    const dwell = timing.dwellMs[trip.tier ?? "large"];
    events.push({ t, kind: "busy", id: last, delta: 1 });
    steps.push({ kind: "stay", t0: t, t1: t + dwell });
    t += dwell;
    events.push({ t, kind: "busy", id: last, delta: -1 });
  }
  if (trip.end === "hit") {
    events.push({ t, kind: "hit", id: last });
    steps.push({ kind: "stay", t0: t, t1: t + HIT_PAUSE_MS });
    t += HIT_PAUSE_MS;
  }
  if (trip.end === "fail" || trip.end === "block") {
    events.push({ t, kind: trip.end, id: last });
    if (lastSeg) steps.push({ kind: "die", seg: lastSeg, t0: t, t1: t + FADE_MS });
    t += FADE_MS;
  }
  if (trip.end === "ok" || trip.end === "hit" || trip.end === "leak") {
    if (trip.end === "leak") events.push({ t, kind: "leak", id: last });
    go([...trip.main].reverse(), trip.end === "leak" ? "l" : "a");
    events.push({ t, kind: "answer", latencyMs: trip.latencyMs!, hit: trip.end === "hit" });
  }
  return { steps, events, end: t };
}

export type Tally = {
  sent: number;
  answered: number;
  hits: number;
  failed: number;
  latencies: number[];
};

/** What the live bar shows once every packet has finished (used directly with reduced motion). */
export function tally(trips: Trip[]): Tally {
  const t: Tally = { sent: trips.length, answered: 0, hits: 0, failed: 0, latencies: [] };
  for (const trip of trips) {
    if (trip.end === "hit") t.hits++;
    if (trip.end === "fail") t.failed++;
    if (trip.latencyMs !== undefined) {
      t.answered++;
      t.latencies.push(trip.latencyMs);
    }
  }
  return t;
}
