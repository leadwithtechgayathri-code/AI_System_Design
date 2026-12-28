"use client";

import type { Design, Problem } from "@lab/content";
import type { Review } from "@lab/sim-engine";
import { useCallback, useState } from "react";
import type { Message } from "@/features/design/LabProvider";
import type { SimState } from "@/features/sim/useSimRunner";
import { sessionProgress } from "./progress";

export type ReviewFlow = {
  hintsLeft: number;
  takeHint(): Promise<void>;
  submitOpen: boolean;
  openSubmit(): void;
  closeSubmit(): void;
  submit(notes: string): Promise<void>;
  /** The open review, with the notes it was given. */
  review: { result: Review; notes: string } | null;
  backToDesign(): void;
  /** Clears hints given (Reset and Try again). */
  resetHints(): void;
};

type Args = {
  problem: Problem;
  design: Design;
  sim: SimState;
  say(m: Message): void;
  setStep(step: "simulate" | "review"): void;
};

export function useReviewFlow({ problem, design, sim, say, setStep }: Args): ReviewFlow {
  const [given, setGiven] = useState<string[]>([]);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [review, setReview] = useState<ReviewFlow["review"]>(null);

  const takeHint = useCallback(async () => {
    const hint = await sim.hint(design, given);
    if (!hint) return;
    setGiven((g) => [...g, hint.id]);
    say({ title: `Hint: ${hint.title}`, text: hint.text });
  }, [sim, design, given, say]);

  const submit = useCallback(
    async (notes: string) => {
      const result = await sim.review(design, notes.trim());
      setSubmitOpen(false);
      if (!result) return;
      if (result.pass) sessionProgress.record(problem.id, problem.level);
      setReview({ result, notes: notes.trim() });
      setStep("review");
    },
    [sim, design, problem.id, problem.level, setStep],
  );

  return {
    hintsLeft: Math.max(0, problem.hints.max - given.length),
    takeHint,
    submitOpen,
    openSubmit: () => setSubmitOpen(true),
    closeSubmit: () => setSubmitOpen(false),
    submit,
    review,
    backToDesign: () => {
      setReview(null);
      setStep("simulate");
    },
    resetHints: () => setGiven([]),
  };
}
