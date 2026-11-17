import type { RandomFn } from './types';

/** Deterministic generator (mulberry32): the same seed always gives the same sequence. */
export function createSeededRandom(seed: number): RandomFn {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomInt(min: number, max: number, random: RandomFn): number {
  const span = max - min + 1;
  // Guards against a random source that returns exactly 1.
  return min + Math.min(Math.floor(random() * span), span - 1);
}

/** Fisher-Yates shuffle into a new array. */
export function shuffle<T>(items: readonly T[], random: RandomFn): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(0, i, random);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
