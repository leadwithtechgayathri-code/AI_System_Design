import { z } from "zod";
import { ComponentKind, LlmTier } from "./vocabulary";

const display = {
  name: z.string().min(1),
  subtitle: z.string(),
  icon: z.string().min(1),
  paletteLabel: z.string().min(1),
  /** ₹ a month for having the component on the board, connected or not. */
  monthlyCost: z.number().min(0),
  /** Plain-language teaching text, for someone meeting the component for the first time. */
  explain: z.strictObject({
    does: z.string().min(1),
    useWhen: z.string().min(1),
    watchOut: z.string().min(1),
  }),
};

const ms = z.number().min(0);
const share = z.number().min(0).max(1);

const LlmTierValues = z.strictObject({
  label: z.string().min(1),
  costPerCall: z.number().min(0),
  latencyMs: ms,
  /** Packet dwell on the node during animation. */
  dwellMs: ms,
  /** Range for one animated answer's model time in the response-time chart. */
  answerLatencyMs: z.tuple([ms, ms]),
});

export const ComponentDef = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("client"), ...display, canBeTarget: z.literal(false) }),
  z.strictObject({
    kind: z.literal("app"),
    ...display,
    capacityRps: z.number().positive(),
    baseLatencyMs: ms,
  }),
  z.strictObject({
    kind: z.literal("lb"),
    ...display,
    latencyMs: ms,
    capacityMultiplier: z.number().min(1),
  }),
  z.strictObject({
    kind: z.literal("cache"),
    ...display,
    hitRate: share,
    lookupMs: ms,
    /** Range for one animated cache-hit answer in the response-time chart. */
    hitLatencyMs: z.tuple([ms, ms]),
  }),
  z.strictObject({
    kind: z.literal("vector"),
    ...display,
    retrievalMs: ms,
    tokenMultiplier: z.number().min(1),
    sideTripMs: ms,
  }),
  z.strictObject({
    kind: z.literal("router"),
    ...display,
    latencyMs: ms,
    smallShare: share,
  }),
  z.strictObject({
    kind: z.literal("llm"),
    ...display,
    defaultTier: LlmTier,
    tiers: z.strictObject({ small: LlmTierValues, large: LlmTierValues }),
  }),
  z.strictObject({
    kind: z.literal("guard"),
    ...display,
    latencyMs: ms,
    blocksInjection: z.boolean(),
  }),
  z.strictObject({ kind: z.literal("mon"), ...display }),
]);
export type ComponentDef = z.infer<typeof ComponentDef>;

export const Catalogue = z
  .strictObject({
    $schema: z.string().optional(),
    simulation: z.strictObject({
      /** Error rate when nothing is overloaded or down. */
      baseErrorRate: share,
      /** Utilisation above which the queue factor is capped. */
      queueSaturation: share,
      queueCap: z.number().min(1),
    }),
    animation: z.strictObject({
      packetSpeedPxPerMs: z.number().positive(),
      spawnEveryMs: ms,
      spawnEverySpikeMs: ms,
      runForMs: ms,
      rippleThrottleMs: ms,
      /** Safety stop for one packet's path through a looping design. */
      maxHops: z.int().positive(),
      countUpMs: z.tuple([ms, ms]),
    }),
    components: z.array(ComponentDef).min(1),
  })
  .superRefine((cat, ctx) => {
    const seen = new Set<string>();
    cat.components.forEach((c, i) => {
      if (seen.has(c.kind)) {
        ctx.addIssue({
          code: "custom",
          path: ["components", i, "kind"],
          message: `"${c.kind}" is listed twice; each kind appears once`,
        });
      }
      seen.add(c.kind);
    });
    for (const kind of ComponentKind.options) {
      if (!seen.has(kind)) {
        ctx.addIssue({
          code: "custom",
          path: ["components"],
          message: `missing the "${kind}" component`,
        });
      }
    }
  });
export type Catalogue = z.infer<typeof Catalogue>;
