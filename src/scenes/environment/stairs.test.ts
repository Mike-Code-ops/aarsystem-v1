import { describe, expect, it } from 'vitest';
import { STEP_RISE, stairProfile } from './stairs';

describe('stairProfile', () => {
  const ground = [0, 0, 0, -4, -4, -4, -4, 0, 0, 0, 4, 4, 4];

  it('never goes under the ground', () => {
    stairProfile(ground).forEach((top, i) => expect(top).toBeGreaterThanOrEqual(ground[i]));
  });

  it('climbs and comes down one small step at a time', () => {
    const tops = stairProfile(ground);
    for (let i = 1; i < tops.length; i++) {
      expect(Math.abs(tops[i] - tops[i - 1])).toBeLessThanOrEqual(STEP_RISE + 1e-9);
    }
  });

  it('lies on flat ground where it can', () => {
    expect(stairProfile([1, 1, 1, 1])).toEqual([1, 1, 1, 1]);
  });
});
