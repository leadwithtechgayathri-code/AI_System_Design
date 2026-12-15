import type { ReactNode } from "react";

type Props = {
  brief: ReactNode;
  canvas: ReactNode;
  results: ReactNode;
  /** Accessible name for the brief panel, usually the problem title's id. */
  briefLabelledBy: string;
};

/**
 * Three columns on a laptop (300 / flexible / 320, then 270 / flexible / 290 below 1181px).
 * At 900px and below the panels stack: brief, canvas, results; the page scrolls.
 */
export function Workspace({ brief, canvas, results, briefLabelledBy }: Props) {
  return (
    <main
      id="main"
      className="flex flex-col split:grid split:min-h-0 split:grid-cols-[270px_minmax(0,1fr)_290px] wide:grid-cols-[300px_minmax(0,1fr)_320px]"
    >
      <aside
        aria-labelledby={briefLabelledBy}
        data-panel="brief"
        className="border-b border-line bg-tint px-5 py-[22px] split:overflow-y-auto split:border-r split:border-b-0"
      >
        {brief}
      </aside>
      <section aria-label="Design workspace" data-panel="canvas" className="flex min-h-0 flex-col">
        {canvas}
      </section>
      <aside
        aria-label="Results"
        data-panel="results"
        className="border-t border-line bg-surface px-5 py-[22px] split:overflow-y-auto split:border-t-0 split:border-l"
      >
        {results}
      </aside>
    </main>
  );
}
