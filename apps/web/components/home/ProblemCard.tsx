"use client";

import Link from "next/link";
import { useProgress } from "@/features/review/useProgress";
import { nextItem, type PathItem } from "@/lib/path";

/** One lesson or problem on the learning path, with its result; the next one to do also lists what it teaches. */
export function ProblemCard({ problem: p, path }: { problem: PathItem; path: PathItem[] }) {
  const progress = useProgress();
  const passed = progress[p.id];
  const isNext = nextItem(path, progress)?.id === p.id;
  return (
    <Link href={p.href} className={`home-card${isNext ? " is-next" : ""}`}>
      <span className="home-card-head">
        <span className="home-card-title">{p.title}</span>
        {passed ? (
          <span className="home-badge is-good">
            {p.kind === "lesson" ? "✓ Done" : `✓ Passed · best ${passed.best}`}
          </span>
        ) : (
          isNext && <span className="home-badge">Start here</span>
        )}
      </span>
      <span className="home-card-meta">
        {p.levelLabel} · {p.type} · About {p.minutes} min
      </span>
      <span className="block">{p.summary}</span>
      {isNext && (
        <span className="home-learn">
          <b>You will learn to</b>
          {p.learn.map((l) => (
            <span key={l}>{l}</span>
          ))}
        </span>
      )}
    </Link>
  );
}
