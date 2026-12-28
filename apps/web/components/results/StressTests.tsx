"use client";

import { useLab } from "@/features/design/LabProvider";

/** Stress-test buttons with their result: Not run, ✓ Survived or ✕ Failed. */
export function StressTests() {
  const { problem, sim } = useLab();
  return (
    <section className="mt-6" aria-labelledby="stress-title">
      <h3 id="stress-title" className="mb-2 text-base font-bold">
        Stress tests
      </h3>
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
              onClick={() => void sim.run(t.id)}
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
