"use client";

import type { ReactNode } from "react";
import { useLab, type Tab } from "@/features/design/LabProvider";

type Props = {
  brief: ReactNode;
  canvas: ReactNode;
  results: ReactNode;
  /** Accessible name for the brief panel, usually the problem title's id. */
  briefLabelledBy: string;
};

const TABS: { id: Tab; label: string }[] = [
  { id: "brief", label: "Brief" },
  { id: "design", label: "Design" },
  { id: "results", label: "Results" },
];

/**
 * Three columns from 1181px (260 / flexible / 280, and 300 / 320 from 1440px).
 * On smaller screens one panel shows at a time, chosen with the Brief / Design / Results switch.
 */
export function Workspace({ brief, canvas, results, briefLabelledBy }: Props) {
  const { tab, setTab, sim } = useLab();
  const targets = sim.normal?.targets;
  const show = (t: Tab) => (tab === t ? "" : "max-split:hidden");
  return (
    <main
      id="main"
      className="flex flex-col split:grid split:min-h-0 split:grid-cols-[260px_minmax(0,1fr)_280px] wide:grid-cols-[300px_minmax(0,1fr)_320px]"
    >
      <div role="group" aria-label="Show" className="lab-tabs lab-small-only">
        {TABS.map((t) => (
          <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>
            {t.label}
            {t.id === "results" && targets && (
              <span>
                {targets.filter((x) => x.met).length}/{targets.length}
                <span className="sr-only"> targets met</span>
              </span>
            )}
          </button>
        ))}
      </div>
      <aside
        aria-labelledby={briefLabelledBy}
        data-panel="brief"
        className={`${show("brief")} border-line bg-tint px-5 py-5 split:overflow-y-auto split:border-r`}
      >
        {brief}
      </aside>
      <section
        aria-label="Design workspace"
        data-panel="canvas"
        className={`${show("design")} flex min-h-0 flex-col`}
      >
        {canvas}
      </section>
      <aside
        aria-label="Results"
        data-panel="results"
        className={`${show("results")} border-line bg-surface px-5 py-5 split:px-4 wide:px-5 split:overflow-y-auto split:border-l`}
      >
        {results}
      </aside>
    </main>
  );
}
