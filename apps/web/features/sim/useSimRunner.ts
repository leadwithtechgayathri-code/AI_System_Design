"use client";

import type { Catalogue, Design, Problem } from "@lab/content";
import type { Hint, LogLine, Review, ScenarioId, StressResult } from "@lab/sim-engine";
import { useCallback, useEffect, useRef, useState } from "react";
import { countWord } from "@/lib/words";
import type { Message } from "@/features/design/LabProvider";
import { SimClient } from "./client";
import type { PacketPlayer } from "./player";
import type { RunResponse } from "./run";
import { tally as tallyAll, type Tally } from "./schedule";
import { useReducedMotion } from "./useReducedMotion";

export type OkRun = Extract<RunResponse, { ok: true }>;
export const EMPTY_TALLY: Tally = { sent: 0, answered: 0, hits: 0, failed: 0, latencies: [] };
/** Pause before results appear with reduced motion, as in the prototype. */
const REDUCED_PAUSE_MS = 300;

type Args = {
  catalogue: Catalogue;
  problem: Problem;
  design: Design;
  say(m: Message): void;
  onStart(): void;
  /** The run finished; `met` when this design meets every target. */
  onEnd(met: boolean): void;
};

export type SimState = {
  running: ScenarioId | null;
  /** The last run of any scenario, with the design it ran on (for component states and live wires). */
  last: { run: OkRun; design: Design } | null;
  /** The last normal run: targets and money. */
  normal: OkRun | null;
  stress: Partial<Record<ScenarioId, StressResult>>;
  log: LogLine[] | null;
  tally: Tally;
  reduced: boolean;
  /** The design that last met every target in a normal run: it can be submitted while unchanged. */
  passed: Design | null;
  run(scenario?: ScenarioId): Promise<void>;
  hint(design: Design, given: string[]): Promise<Hint | null>;
  review(design: Design, notes: string): Promise<Review | null>;
  /** Forgets all results, as Reset does. */
  clear(): void;
  registerPlayer(p: PacketPlayer | null): void;
};

export function useSimRunner({ catalogue, problem, design, say, onStart, onEnd }: Args): SimState {
  const reduced = useReducedMotion();
  const client = useRef<SimClient | null>(null);
  const player = useRef<PacketPlayer | null>(null);
  const seed = useRef(1);
  const [running, setRunning] = useState<ScenarioId | null>(null);
  const [last, setLast] = useState<SimState["last"]>(null);
  const [normal, setNormal] = useState<OkRun | null>(null);
  const [stress, setStress] = useState<SimState["stress"]>({});
  const [log, setLog] = useState<LogLine[] | null>(null);
  const [tally, setTally] = useState<Tally>(EMPTY_TALLY);
  const [passed, setPassed] = useState<Design | null>(null);

  useEffect(() => {
    client.current = new SimClient(catalogue, problem);
    return () => client.current?.dispose();
  }, [catalogue, problem]);

  const run = useCallback(
    async (scenario: ScenarioId = "normal") => {
      if (running || !client.current) return;
      const test = problem.simulation.stressTests.find((s) => s.id === scenario);
      const peak = problem.requirements.traffic.peakRps;
      const result = await client.current.run({ design, scenario, seed: seed.current++ });
      if (!result.ok) {
        say({ title: "The design cannot run yet", text: result.message });
        return;
      }
      onStart();
      setRunning(scenario);
      setTally(EMPTY_TALLY);
      setLast({ run: result, design });
      say(
        test
          ? { title: "Stress test running", text: test.description }
          : {
              title: "Simulation running",
              text: `A normal day at peak: ${peak} requests a second. Filled dots are questions, rings are answers coming back.`,
            },
      );

      const a = catalogue.animation;
      const llm = catalogue.components.find((c) => c.kind === "llm");
      const vector = catalogue.components.find((c) => c.kind === "vector");
      if (reduced || !player.current) {
        await new Promise((r) => setTimeout(r, REDUCED_PAUSE_MS));
        setTally(tallyAll(result.trips));
      } else {
        await player.current.play({
          trips: result.trips,
          gapMs: scenario === "spike" ? a.spawnEverySpikeMs : a.spawnEveryMs,
          timing: {
            speed: a.packetSpeedPxPerMs,
            dwellMs:
              llm?.kind === "llm"
                ? { small: llm.tiers.small.dwellMs, large: llm.tiers.large.dwellMs }
                : { small: 0, large: 0 },
            sideTripMs: vector?.kind === "vector" ? vector.sideTripMs : 0,
          },
          rippleMs: a.rippleThrottleMs,
          vectorId: result.vectorId,
          nodes: new Map(design.nodes.map((n) => [n.id, { x: n.x, y: n.y, kind: n.kind }])),
          clientId: design.nodes.find((n) => n.kind === "client")!.id,
          onTally: setTally,
        });
      }
      setRunning(null);

      if (result.stress) {
        const s = result.stress;
        onEnd(passed === design);
        setStress((prev) => ({ ...prev, [scenario]: s }));
        setLog([{ tone: s.survived ? "ok" : "no", text: s.message }, ...result.log]);
        say(
          s.survived
            ? { title: "Stress test survived", text: `${s.message}.`, action: "results" }
            : {
                title: "Stress test failed",
                text: `${s.message}. You can still submit, but the reviewer runs this test too.`,
                action: "results",
              },
        );
        return;
      }
      setNormal(result);
      setLog(result.log);
      const missed = result.targets.filter((t) => !t.met);
      setPassed(missed.length === 0 ? design : null);
      onEnd(missed.length === 0);
      const total = result.targets.length;
      say(
        missed.length === 0
          ? {
              title: `All ${countWord(total)} targets met`,
              text: "Try the stress tests to see how your design behaves under pressure, then submit it for review.",
              action: "submit",
            }
          : {
              title: `${total - missed.length} of ${total} targets met`,
              text: `Missed: ${missed.map((t) => t.label.toLowerCase()).join(", ")}. Change the design and run again, or take a hint.`,
              action: "hint",
            },
      );
    },
    [running, problem, catalogue, design, reduced, passed, say, onStart, onEnd],
  );

  const registerPlayer = useCallback((p: PacketPlayer | null) => {
    player.current = p;
  }, []);

  const hint = useCallback(
    async (d: Design, given: string[]) => (client.current ? client.current.hint(d, given) : null),
    [],
  );
  const review = useCallback(
    async (d: Design, notes: string) => (client.current ? client.current.review(d, notes) : null),
    [],
  );

  const clear = useCallback(() => {
    setLast(null);
    setNormal(null);
    setStress({});
    setLog(null);
    setTally(EMPTY_TALLY);
    setPassed(null);
  }, []);

  return {
    running,
    last,
    normal,
    stress,
    log,
    tally,
    reduced,
    passed,
    run,
    hint,
    review,
    clear,
    registerPlayer,
  };
}
