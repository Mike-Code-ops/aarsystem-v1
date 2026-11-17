import { describe, expect, it } from 'vitest';
import {
  MAX_FACTOR,
  MIN_FACTOR,
  OPTION_COUNT,
  generateExercise,
  generateExercises,
  randomInt,
} from './exercises';
import type { RandomFn } from './types';

// Small deterministic PRNG (mulberry32) so failures can be reproduced.
function seeded(seed: number): RandomFn {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SAMPLES = 2000;
const samples = generateExercises(SAMPLES, seeded(42));

describe('randomInt', () => {
  it('stays inside the range, including both ends', () => {
    expect(randomInt(2, 9, () => 0)).toBe(2);
    expect(randomInt(2, 9, () => 0.999999)).toBe(9);
    expect(randomInt(2, 9, () => 1)).toBe(9);
  });
});

describe('generateExercise', () => {
  it('computes the correct product', () => {
    for (const exercise of samples) {
      expect(exercise.answer).toBe(exercise.factorA * exercise.factorB);
    }
  });

  it('uses factors between 2 and 9', () => {
    for (const { factorA, factorB } of samples) {
      for (const factor of [factorA, factorB]) {
        expect(Number.isInteger(factor)).toBe(true);
        expect(factor).toBeGreaterThanOrEqual(MIN_FACTOR);
        expect(factor).toBeLessThanOrEqual(MAX_FACTOR);
      }
    }
  });

  it('always offers four distinct positive options', () => {
    for (const { options } of samples) {
      expect(options).toHaveLength(OPTION_COUNT);
      expect(new Set(options).size).toBe(OPTION_COUNT);
      for (const option of options) {
        expect(Number.isInteger(option)).toBe(true);
        expect(option).toBeGreaterThan(0);
      }
    }
  });

  it('always includes the correct answer', () => {
    for (const { answer, options } of samples) {
      expect(options).toContain(answer);
    }
  });

  it('places the correct answer in every position over many exercises', () => {
    const positions = new Set(samples.map(({ answer, options }) => options.indexOf(answer)));
    expect([...positions].sort()).toEqual([0, 1, 2, 3]);
  });

  it('still works with a degenerate random source', () => {
    for (const random of [() => 0, () => 0.999999]) {
      const { answer, options } = generateExercise(random);
      expect(options).toHaveLength(OPTION_COUNT);
      expect(new Set(options).size).toBe(OPTION_COUNT);
      expect(options).toContain(answer);
    }
  });
});

describe('generateExercises', () => {
  it('returns the requested number of exercises', () => {
    expect(generateExercises(10, seeded(1))).toHaveLength(10);
  });
});
