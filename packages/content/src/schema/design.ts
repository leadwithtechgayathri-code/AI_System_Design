import { z } from "zod";
import { ComponentKind, Id, LlmTier } from "./vocabulary";

export const DesignNode = z
  .strictObject({
    id: Id,
    kind: ComponentKind,
    tier: LlmTier.optional(),
    x: z.number(),
    y: z.number(),
  })
  .refine((n) => (n.kind === "llm") === (n.tier !== undefined), {
    message: "give a tier (small or large) for an llm node, and only for an llm node",
    path: ["tier"],
  });
export type DesignNode = z.infer<typeof DesignNode>;

/** A directed connection: requests flow from the first node to the second. */
export const DesignEdge = z.tuple([Id, Id]);
export type DesignEdge = z.infer<typeof DesignEdge>;

export const Design = z
  .strictObject({ nodes: z.array(DesignNode).min(1), edges: z.array(DesignEdge) })
  .superRefine((d, ctx) => {
    const ids = new Set<string>();
    d.nodes.forEach((n, i) => {
      if (ids.has(n.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["nodes", i, "id"],
          message: `duplicate node id "${n.id}"`,
        });
      }
      ids.add(n.id);
    });
    const clients = d.nodes.filter((n) => n.kind === "client").length;
    if (clients !== 1) {
      ctx.addIssue({
        code: "custom",
        path: ["nodes"],
        message: `a design needs exactly one client (Users) node, found ${clients}`,
      });
    }
    const kindOf = new Map(d.nodes.map((n) => [n.id, n.kind]));
    const pairs = new Set<string>();
    d.edges.forEach(([from, to], i) => {
      for (const [end, id] of [
        [0, from],
        [1, to],
      ] as const) {
        if (!ids.has(id)) {
          ctx.addIssue({
            code: "custom",
            path: ["edges", i, end],
            message: `no node with id "${id}"`,
          });
        }
      }
      if (from === to) {
        ctx.addIssue({
          code: "custom",
          path: ["edges", i],
          message: "a node cannot connect to itself",
        });
      }
      if (kindOf.get(to) === "client") {
        ctx.addIssue({
          code: "custom",
          path: ["edges", i, 1],
          message: "Users cannot be a target",
        });
      }
      const key = `${from}>${to}`;
      if (pairs.has(key)) {
        ctx.addIssue({
          code: "custom",
          path: ["edges", i],
          message: `duplicate edge ${from} → ${to}`,
        });
      }
      pairs.add(key);
    });
  });
export type Design = z.infer<typeof Design>;
