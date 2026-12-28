"use client";

import { inr } from "@lab/sim-engine";
import { useLab } from "@/features/design/LabProvider";

/** Where the monthly cost goes, after a normal run. */
export function Money() {
  const m = useLab().sim.normal?.metrics;
  if (!m) return null;
  return (
    <section className="mt-6" aria-labelledby="money-title">
      <h3 id="money-title" className="mb-2 text-base font-bold">
        Where the money goes
      </h3>
      <dl className="lab-kv">
        <div>
          <dt>LLM calls</dt>
          <dd data-money="llm">{inr(m.llm)}</dd>
        </div>
        <div>
          <dt>Servers and services</dt>
          <dd data-money="infra">{inr(m.infra)}</dd>
        </div>
      </dl>
      <p className="mt-2 text-[13px] text-quiet">
        Simulated, approximate monthly figures for teaching.
      </p>
    </section>
  );
}
