import { describe, expect, it } from 'vitest';
import { createSeededRandom, randomInt, shuffle } from './random';

describe('createSeededRandom', () => {
  it('repeats the same sequence for the same seed', () => {
    const first = createSeededRandom(123);
    const second = createSeededRandom(123);
    for (let i = 0; i < 50; i++) {
      expect(first()).toBe(second());
    }
  });

  it('returns values in [0, 1)', () => {
    const random = createSeededRandom(9);
    for (let i = 0; i < 1000; i++) {
      const value = random();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});

describe('randomInt', () => {
  it('stays inside the range, including both ends', () => {
    expect(randomInt(2, 9, () => 0)).toBe(2);
    expect(randomInt(2, 9, () => 0.999999)).toBe(9);
    expect(randomInt(2, 9, () => 1)).toBe(9);
  });
});

describe('shuffle', () => {
  it('returns a permutation and leaves the input untouched', () => {
    const input = [1, 2, 3, 4, 5, 6];
    const result = shuffle(input, createSeededRandom(4));
    expect([...result].sort()).toEqual(input);
    expect(input).toEqual([1, 2, 3, 4, 5, 6]);
  });
});
