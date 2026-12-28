/** A random number source returning values in [0, 1). */
export type Rng = () => number;

/** Seeded generator (mulberry32): the same seed always gives the same sequence. */
export function createRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A value in [min, max). */
export const between = (rng: Rng, [min, max]: readonly [number, number]) =>
  min + rng() * (max - min);
