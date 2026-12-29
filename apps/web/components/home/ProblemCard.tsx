"use client";

import Link from "next/link";
import { useProgress } from "@/features/review/useProgress";
import { nextProblem, type PathProblem } from "@/lib/path";

/** One problem on the learning path, with what it teaches and the learner's best score. */
export function ProblemCard({ problem: p, path }: { problem: PathProblem; path: PathProblem[] }) {
  const progress = useProgress();
  const passed = progress[p.id];
  const isNext = nextProblem(path, progress)?.id === p.id;
  return (
    <Link href={`/problems/${p.id}`} className={`home-card${isNext ? " is-next" : ""}`}>
      <span className="home-card-head">
        <span className="home-card-title">{p.title}</span>
        {passed ? (
          <span className="home-badge is-good">✓ Passed · best {passed.best}</span>
        ) : (
          isNext && <span className="home-badge">Start here</span>
        )}
      </span>
      <span className="home-card-meta">
        {p.levelLabel} · {p.type} · About {p.minutes} min
      </span>
      <span className="block">{p.summary}</span>
      <span className="home-learn">
        <b>You will learn to</b>
        {p.learn.map((l) => (
          <span key={l}>{l}</span>
        ))}
      </span>
    </Link>
  );
}
