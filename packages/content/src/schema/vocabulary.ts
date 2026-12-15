import { z } from "zod";

/** Component kinds the engine knows how to simulate. A new kind needs engine code. */
export const ComponentKind = z.enum([
  "client",
  "app",
  "lb",
  "cache",
  "vector",
  "router",
  "llm",
  "guard",
  "mon",
]);
export type ComponentKind = z.infer<typeof ComponentKind>;

export const LlmTier = z.enum(["small", "large"]);
export type LlmTier = z.infer<typeof LlmTier>;

/** Facts analyze() derives from a design (see docs/SIMULATION_SPEC.md). */
export const Flag = z.enum(["valid", "cache", "routerActive", "rag", "guard", "lb", "mon"]);
export type Flag = z.infer<typeof Flag>;

export const ModelMix = z.enum(["mix", "large", "small"]);

/** Values model() returns for one scenario. */
export const Metric = z.enum(["avg", "cost", "llm", "infra", "err", "hall", "rho"]);
export type Metric = z.infer<typeof Metric>;

export const ScenarioId = z.enum(["normal", "spike", "outage", "inject"]);
export type ScenarioId = z.infer<typeof ScenarioId>;

export const Comparison = z.enum(["<", "<=", ">", ">=", "=="]);

/** Placeholders allowed in message templates, filled by the engine. */
export const PLACEHOLDERS = [
  "llmCost",
  "cost",
  "avgSeconds",
  "errPct",
  "errPctRounded",
  "loadPct",
  "cacheHitPct",
  "smallSharePct",
] as const;

const placeholderPattern = /\{(\w+)\}/g;

/** A message that may contain {placeholders} from PLACEHOLDERS. */
export const Template = z
  .string()
  .min(1)
  .superRefine((text, ctx) => {
    for (const [, name] of text.matchAll(placeholderPattern)) {
      if (!(PLACEHOLDERS as readonly string[]).includes(name!)) {
        ctx.addIssue({
          code: "custom",
          message: `unknown placeholder {${name}}; use one of ${PLACEHOLDERS.map((p) => `{${p}}`).join(", ")}`,
        });
      }
    }
  });

export const Id = z
  .string()
  .regex(/^[a-z][a-z0-9-]*$/, "use lower-case letters, digits and dashes, starting with a letter");

export const Point = z.tuple([z.number(), z.number()]);
