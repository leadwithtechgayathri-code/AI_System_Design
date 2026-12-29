"use client";

import Link from "next/link";
import { useProgress } from "@/features/review/useProgress";
import { nextProblem, type PathProblem } from "@/lib/path";

/** The one main action on the home page: start, or carry on where the learner left off. */
export function StartButton({ path }: { path: PathProblem[] }) {
  const progress = useProgress();
  const next = nextProblem(path, progress);
  const target = next ?? path[0]!;
  const started = Object.keys(progress).length > 0;
  return (
    <div className="home-start">
      <Link href={`/problems/${target.id}`} className="home-cta">
        {!next ? "Practise again" : started ? "Continue learning" : "Start learning"}
      </Link>
      <p>
        {!next
          ? "You have passed every problem available so far."
          : `${started ? "Next" : "First"} problem: ${target.levelLabel}, about ${target.minutes} minutes`}
      </p>
    </div>
  );
}
