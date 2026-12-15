import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, it } from "vitest";
import { jsonSchemas } from "../src/json-schema";
import { checkContent, loadContent, loadProblem } from "../src/load";
import { formatPath } from "../src/format";
import { REAL } from "./helpers";

describe("the real content", () => {
  it("passes validation", () => {
    const result = checkContent(REAL);
    expect(result.ok ? [] : result.lines).toEqual([]);
  });

  it("loads the returns-policy bot with defaults filled in", () => {
    const p = loadProblem("returns-policy-bot", REAL);
    expect(p.title).toBe("Returns-policy support bot");
    expect(p.requirements.targets.map((t) => t.id)).toEqual(["avg", "cost", "hall", "err"]);
    const spike = p.simulation.stressTests.find((s) => s.id === "spike")!;
    expect(spike.trafficMultiplier).toBe(10);
    expect(spike.largeProviderDown).toBe(false);
    expect(p.variants).toEqual([]);
    expect(p.reference.rows[0]!.reference).toBe("✓ Included");
  });

  it("has the catalogue values from docs/SIMULATION_SPEC.md", () => {
    const { catalogue } = loadContent(REAL);
    const cost = Object.fromEntries(catalogue.components.map((c) => [c.kind, c.monthlyCost]));
    expect(cost).toEqual({
      client: 0,
      app: 1500,
      lb: 1000,
      cache: 2000,
      vector: 4000,
      router: 500,
      llm: 0,
      guard: 1500,
      mon: 1000,
    });
    const llm = catalogue.components.find((c) => c.kind === "llm");
    expect(llm?.kind === "llm" && llm.tiers.large.costPerCall).toBe(0.25);
  });

  it("caches the default load", () => {
    expect(loadContent()).toBe(loadContent());
  });

  it("reports an unknown problem id", () => {
    expect(() => loadProblem("nope", REAL)).toThrow(/No problem with id "nope"/);
  });
});

describe("generated JSON Schema files", () => {
  const schemas = jsonSchemas();

  it.each(Object.keys(schemas))("%s is up to date (run pnpm content:schema)", (name) => {
    expect(readFileSync(join(REAL, "schema", name), "utf8")).toBe(schemas[name]);
  });

  it.each([
    ["components.schema.json", "components.json"],
    ["levels.schema.json", "levels.json"],
    ["problem.schema.json", "problems/returns-policy-bot.json"],
  ])("%s accepts %s, so editors show no false errors", (schemaName, file) => {
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    const validate = ajv.compile(JSON.parse(schemas[schemaName]!));
    const ok = validate(JSON.parse(readFileSync(join(REAL, file), "utf8")));
    expect(ok ? [] : validate.errors).toEqual([]);
  });
});

describe("formatPath", () => {
  it("writes array indexes in brackets", () => {
    expect(formatPath(["requirements", "targets", 1, "value"])).toBe(
      "requirements.targets[1].value",
    );
    expect(formatPath([])).toBe("");
  });
});
