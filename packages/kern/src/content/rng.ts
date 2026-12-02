import type { Rng } from "./exercise";

/** Kleiner deterministischer Zufallsgenerator (mulberry32) – gleiche Seeds, gleiche Aufgaben. */
export function createRng(seed = Date.now()): Rng {
  let state = seed >>> 0;
  const rng: Rng = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  states.set(rng, () => state);
  return rng;
}

const states = new WeakMap<Rng, () => number>();
/** Aktueller Zustand eines Generators aus createRng (createRng(zustand) läuft von hier an gleich weiter); sonst undefined */
export function rngState(rng: Rng): number | undefined { return states.get(rng)?.(); }
