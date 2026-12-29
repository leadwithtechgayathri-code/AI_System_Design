"use client";

import Link from "next/link";
import { useProgress } from "@/features/review/useProgress";
import { nextItem, type PathItem } from "@/lib/path";

/** The one main action on the home page: start, or carry on where the learner left off. */
export function StartButton({ path }: { path: PathItem[] }) {
  const progress = useProgress();
  const next = nextItem(path, progress);
  const target = next ?? path[0]!;
  const started = Object.keys(progress).length > 0;
  return (
    <div className="home-start">
      <Link href={target.href} className="home-cta">
        {!next ? "Practise again" : started ? "Continue learning" : "Start learning"}
      </Link>
      <p>
        {!next
          ? "You have passed everything available so far."
          : `${started ? "Next" : "First"} ${target.kind}: ${target.levelLabel}, about ${target.minutes} minutes`}
      </p>
    </div>
  );
}
