import { describe, expect, it } from 'vitest';
import { getExerciseList } from './exerciseLists';
import { FACTOR_SETS, getFactorSet } from './factorSets';
import { generateLaterSessionList } from './laterSessionGenerator';
import { generateExerciseList } from './listGenerator';
import { findSessionViolations } from './sessionRules';

const SEEDS = Array.from({ length: 25 }, (_, index) => index + 1);

describe('generateLaterSessionList', () => {
  it('builds sessions 2 and 3 that follow every rule after each session 1 list', () => {
    for (const set of FACTOR_SETS) {
      const a = getExerciseList(`${set.id}-A`);
      for (const seed of SEEDS) {
        const b = generateLaterSessionList(set, 'B', seed * 10 + 2, [a]);
        const c = generateLaterSessionList(set, 'C', seed * 10 + 3, [a, b]);
        expect(findSessionViolations([a, b, c], set), `${set.id} seed ${seed}`).toEqual([]);
      }
    }
  });

  it('gives the same list for the same seed and earlier sessions', () => {
    const set = getFactorSet('3-4');
    const a = getExerciseList('3-4-A');
    expect(generateLaterSessionList(set, 'B', 8, [a])).toEqual(
      generateLaterSessionList(set, 'B', 8, [a]),
    );
  });

  it('names the list after the set and the variant', () => {
    const a = getExerciseList('3-4-A');
    expect(generateLaterSessionList(getFactorSet('3-4'), 'B', 4, [a]).id).toBe('3-4-B');
  });

  it('fails when session 1 makes the rules impossible to meet together', () => {
    // Without a × 1 in session 1, the three × 1 of 2, 5 and 10 cannot fit in two sessions.
    const set = getFactorSet('2-5-10');
    const a = generateExerciseList(set, 'A', 1);
    expect(a.exercises.some(({ factorB }) => factorB === 1)).toBe(false);
    expect(() => generateLaterSessionList(set, 'B', 12, [a])).toThrow();
  });
});
