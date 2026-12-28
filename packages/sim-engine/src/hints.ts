import type { Context } from "./context";

export type Hint = { id: string; title: string; text: string; left: number };

/**
 * The next hint: the first one the design needs that has not been given, else the first
 * one it needs, else the fallback. None once the limit is reached.
 */
export function nextHint(ctx: Context, given: readonly string[]): Hint | null {
  const { hints } = ctx.sim.problem;
  if (given.length >= hints.max) return null;
  const needed = hints.items.filter((h) => ctx.check(h.when));
  const hint =
    needed.find((h) => !given.includes(h.id)) ??
    needed[0] ??
    hints.items.find((h) => h.id === hints.fallback)!;
  return { id: hint.id, title: hint.title, text: hint.text, left: hints.max - given.length - 1 };
}
