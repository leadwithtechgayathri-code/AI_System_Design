import { describe, expect, it } from "vitest";
import { fill, placeholders } from "../src/format";
import { nextHint } from "../src/hints";
import { run } from "../src/index";
import { runLog, stressTest, targets } from "../src/results";
import { score } from "../src/score";
import { ctx, design, reference, sim, withProblem } from "./fixtures";

const NOTES =
  "Retrieval grounds answers; the cache and router cut cost; the load balancer survives sale day.";

describe("targets", () => {
  it("draws bars with the default and the given marker", () => {
    const [avg, , hall, err] = targets(ctx(reference("routed")));
    expect(avg!.marker).toBeCloseTo(2000 / 4500);
    expect(avg!.fill).toBeCloseTo(ctx(reference("routed")).metrics().avg / 4500);
    expect([hall!.fill, hall!.marker]).toEqual([0.2, 0.35]);
    expect(err!.fill).toBeCloseTo(0.002 / 0.125 + 0.02);
    expect(err!.marker).toBe(0.1);
  });

  it("caps a bar at full and shows an unknown level as empty", () => {
    const odd = withProblem((p) => {
      const hall = p.requirements.targets[2]!;
      if (hall.bar.kind === "levels") hall.bar.levels = { Low: 0.2 };
    });
    const t = targets(ctx(reference("start"), "", odd));
    expect(t[1]!.fill).toBe(114000 / 130000);
    expect(t[2]!.fill).toBe(0);
    expect(targets(ctx(reference("start"))).find((x) => x.id === "avg")!.fill).toBeLessThanOrEqual(
      1,
    );
  });
});

describe("stress tests", () => {
  it("explains each result with the problem's messages", () => {
    const start = ctx(reference("start"));
    expect(stressTest(start, "spike").message).toBe(
      "The app server was overloaded and 79% of requests failed. One server cannot take 120 requests a second",
    );
    expect(stressTest(start, "outage").message).toBe(
      "Every request failed: the design depends on a single model provider",
    );
    expect(stressTest(ctx(reference("rag-cache")), "outage").message).toBe(
      "Only cached answers survived; 65% of users got errors",
    );
    const final = ctx(reference("guided-final"));
    expect(stressTest(final, "spike").message).toBe(
      "The load balancer scaled out; errors stayed at 0.2%",
    );
    expect(stressTest(final, "outage").survived).toBe(true);
    expect(stressTest(final, "inject")).toMatchObject({
      survived: false,
      label: "Prompt-injection attack",
    });
  });

  it("falls back to the last message when none applies, and rejects unknown tests", () => {
    const strict = withProblem((p) => {
      p.simulation.stressTests[0]!.failed = [
        { if: { kind: "flag", flag: "guard" }, text: "Only if guarded" },
      ];
    });
    expect(stressTest(ctx(reference("start"), "", strict), "spike").message).toBe(
      "Only if guarded",
    );
    const noInject = withProblem((p) => {
      p.simulation.stressTests = p.simulation.stressTests.filter((s) => s.id !== "inject");
    });
    expect(() => stressTest(ctx(reference("start"), "", noInject), "inject")).toThrow(
      /No stress test/,
    );
  });
});

describe("run log", () => {
  it("matches the prototype for the starting and routed designs", () => {
    expect(runLog(ctx(reference("start")))).toEqual([
      {
        tone: "no",
        text: "Every question went to the large model: ₹1,12,500 a month in LLM calls",
      },
      { tone: "no", text: "The model never saw the policy documents, so it guessed answers" },
      { tone: "ok", text: "App server at 48% of capacity" },
    ]);
    expect(runLog(ctx(reference("routed"))).map((l) => l.text)).toEqual([
      "Semantic cache answered 35% of questions without calling the model",
      "Model router sent 70% of questions to the small model",
      "Retrieval added policy text to every prompt (+150 ms, +20% tokens)",
      "App server at 48% of capacity",
    ]);
  });

  it("flags a hot server and a small-only model, and lists the guardrail", () => {
    const busy = withProblem((p) => {
      p.requirements.traffic.peakRps = 24;
    });
    const c = ctx(
      design(["c:client", "a:app", "g:guard", "s:llm-small"], ["c>a", "a>g", "g>s"]),
      "",
      busy,
    );
    expect(runLog(c)).toEqual([
      { tone: "no", text: "Only a small model: cheap, but weaker on complex refund cases" },
      { tone: "no", text: "The model never saw the policy documents, so it guessed answers" },
      { tone: "no", text: "App server at 96% of capacity" },
      { tone: "ok", text: "Guardrail checked every message (+80 ms)" },
    ]);
  });
});

describe("hints", () => {
  const start = ctx(reference("start"));

  it("gives retrieval, then cache, then router for the starting design, then stops", () => {
    expect(nextHint(start, [])).toMatchObject({ id: "rag", left: 2 });
    expect(nextHint(start, ["rag"])).toMatchObject({ id: "cache", left: 1 });
    expect(nextHint(start, ["rag", "cache"])).toMatchObject({ id: "router", left: 0 });
    expect(nextHint(start, ["rag", "cache", "router"])).toBeNull();
  });

  it("repeats the first needed hint once every needed one is given", () => {
    const noRetrieval = design(
      ["c:client", "a:app", "k:cache", "r:router", "s:llm-small", "l:llm-large"],
      ["c>a", "a>k", "k>r", "r>s", "r>l"],
    );
    expect(nextHint(ctx(noRetrieval), ["rag"])?.id).toBe("rag");
    expect(nextHint(ctx(reference("rag-cache")), ["router"])?.id).toBe("router");
  });

  it("uses the fallback when the design needs none", () => {
    expect(nextHint(ctx(reference("routed")), [])?.id).toBe("cache");
  });

  it("helps an invalid design from the first hint", () => {
    expect(nextHint(ctx(design(["c:client", "a:app"], ["c>a"])), [])?.id).toBe("rag");
  });
});

describe("score", () => {
  it("reviews the starting design: fails, with gaps and the sale-day question", () => {
    const r = score(ctx(reference("start")));
    expect(r.score).toBe(Math.round((1 / 4) * 40 + (5 + 12 + 0 + 4 + 2 + 0 + 0) * 0.6));
    expect([r.pass, r.headline]).toEqual([false, "Not yet: the design needs another pass"]);
    expect(r.works).toEqual(["The design runs end to end."]);
    expect(r.gaps).toHaveLength(6);
    expect(r.followUp).toMatch(/^Sale day brings 10 times the traffic/);
    expect(r.dimensions.map((d) => d.points)).toEqual([5, 12, 0, 4, 2, 0, 0]);
  });

  it("reviews the guided final design: passes, with what works and the cache question", () => {
    const r = score(ctx(reference("guided-final"), NOTES));
    expect(r.headline).toBe("Passed: a sound, affordable design");
    expect(r.works).toHaveLength(4);
    expect(r.gaps).toEqual([
      "No input guardrail: in the injection test, malicious messages reached the model.",
      "No monitoring: you would not see cost, latency or bad answers drift after launch.",
    ]);
    expect(r.senior).toHaveLength(3);
    expect(r.followUp).toBe(
      "Your cache serves about 35% of questions. The returns policy changes next Monday. How do you make sure no customer gets the old answer?",
    );
    expect(r.dimensions.map((d) => d.points)).toEqual([20, 16, 18, 15, 7, 3, 5]);
    expect(r.reference.map((row) => row.yours)).toEqual([
      "✓ Included",
      "✓ Included",
      "✓ Included",
      "✓ Included",
      "✕ Missing",
      "✓ Included",
      "✕ Missing",
      "Not in this palette",
    ]);
    expect(r.reference.at(-1)!.included).toBeNull();
  });

  it("scores short notes 3 and a cheap design 10 for cost", () => {
    const r = score(ctx(reference("routed"), "ok"));
    expect(r.dimensions.find((d) => d.id === "justification")!.points).toBe(3);
    expect(r.dimensions.find((d) => d.id === "cost")!.points).toBe(10);
  });

  it("gives 1 safety point when the outage fails for under half the users", () => {
    const r = score(ctx(reference("rag-cache")));
    expect(r.dimensions.find((d) => d.id === "safety")!.points).toBe(0);
    const almost = withProblem((p) => {
      p.simulation.stressTests[1]!.surviveWhen = { kind: "flag", flag: "guard" };
    });
    const routed = score(ctx(reference("routed"), "", almost));
    expect(routed.dimensions.find((d) => d.id === "safety")!.points).toBe(1);
  });

  it("has no follow-up question when none applies", () => {
    const none = withProblem((p) => {
      p.debrief.followUp = [
        { if: { kind: "flag", flag: "guard" }, text: "Guarded?", answer: "Yes." },
      ];
    });
    expect(score(ctx(reference("start"), "", none)).followUp).toBeUndefined();
  });
});

describe("run", () => {
  it("reports an invalid design with its message", () => {
    const r = run(sim, design(["c:client", "a:app"], ["c>a"]));
    expect(r).toMatchObject({ ok: false, message: expect.stringMatching(/never reach a model/) });
  });

  it("returns metrics, targets and log for a valid design", () => {
    const r = run(sim, reference("start"));
    expect(r.ok && [r.targets.length, r.log.length, Math.round(r.metrics.cost)]).toEqual([
      4, 3, 114000,
    ]);
  });
});

describe("format", () => {
  it("leaves an unknown placeholder as written", () => {
    expect(fill("{cost} and {nope}", { cost: "₹1" })).toBe("₹1 and {nope}");
  });

  it("caps the load figure at 999%", () => {
    const m = { ...ctx(reference("start")).metrics(), rho: 50 };
    expect(placeholders(m, sim).loadPct).toBe("999");
  });
});
