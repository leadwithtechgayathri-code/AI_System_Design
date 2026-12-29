"use client";

import { useLab } from "@/features/design/LabProvider";

/** Stress-test buttons with their result: Not run, ✓ Survived or ✕ Failed. */
export function StressTests() {
  const { problem, sim, setTab } = useLab();
  return (
    <section className="mt-6" aria-labelledby="stress-title">
      <h3 id="stress-title" className="mb-2 text-base font-bold">
        Stress tests
      </h3>
      <p className="-mt-1 mb-2 text-sm text-quiet">
        Optional: see what breaks on a bad day, before your users do.
      </p>
      <div className="grid gap-2">
        {problem.simulation.stressTests.map((t) => {
          const r = sim.stress[t.id];
          return (
            <button
              key={t.id}
              type="button"
              className="lab-btn lab-stress"
              data-stress={t.id}
              disabled={sim.running !== null}
              onClick={() => {
                setTab("design"); // on small screens, watch it happen
                void sim.run(t.id);
              }}
            >
              <span>{t.label}</span>
              <em className={r ? (r.survived ? "is-good" : "is-bad") : ""}>
                {sim.running === t.id
                  ? "Running…"
                  : r
                    ? r.survived
                      ? "✓ Survived"
                      : "✕ Failed"
                    : "Not run"}
              </em>
            </button>
          );
        })}
      </div>
    </section>
  );
}
