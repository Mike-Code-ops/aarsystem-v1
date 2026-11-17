import { describe, expect, it } from 'vitest';
import { FACTOR_SETS, OTHER_FACTOR_MAX, OTHER_FACTOR_MIN } from './factorSets';
import { generateExerciseList } from './listGenerator';
import { findRuleViolations, nearProducts, OPTIONS_PER_EXERCISE } from './listRules';

const SEEDS = Array.from({ length: 300 }, (_, index) => index + 1);

describe('nearProducts', () => {
  it('gives products of the same table or of the neighbour factor', () => {
    expect(nearProducts(7, 8).sort((a, b) => a - b)).toEqual([42, 48, 49, 63, 64, 70]);
  });

  it('only gives positive values different from the answer', () => {
    for (let a = 2; a <= 10; a++) {
      for (let b = OTHER_FACTOR_MIN; b <= OTHER_FACTOR_MAX; b++) {
        for (const value of nearProducts(a, b)) {
          expect(value).toBeGreaterThan(0);
          expect(value).not.toBe(a * b);
        }
      }
    }
  });

  it('always has at least three candidates, enough for the distractors', () => {
    for (let a = 2; a <= 10; a++) {
      for (let b = OTHER_FACTOR_MIN; b <= OTHER_FACTOR_MAX; b++) {
        expect(nearProducts(a, b).length).toBeGreaterThanOrEqual(OPTIONS_PER_EXERCISE - 1);
      }
    }
  });
});

describe('generateExerciseList', () => {
  it('follows every rule for any seed in every factor set', () => {
    for (const set of FACTOR_SETS) {
      for (const seed of SEEDS) {
        expect(findRuleViolations(generateExerciseList(set, 'T', seed), set)).toEqual([]);
      }
    }
  });

  it('computes correct products with four distinct positive options including the answer', () => {
    for (const set of FACTOR_SETS) {
      for (const { factorA, factorB, answer, options } of generateExerciseList(set, 'T', 7)
        .exercises) {
        expect(answer).toBe(factorA * factorB);
        expect(new Set(options).size).toBe(OPTIONS_PER_EXERCISE);
        expect(options).toContain(answer);
        options.forEach((option) => expect(option).toBeGreaterThan(0));
      }
    }
  });

  it('gives the same list for the same seed', () => {
    for (const set of FACTOR_SETS) {
      expect(generateExerciseList(set, 'A', 42)).toEqual(generateExerciseList(set, 'A', 42));
    }
  });

  it('gives different lists for different seeds', () => {
    const [set] = FACTOR_SETS;
    expect(generateExerciseList(set, 'A', 1).exercises).not.toEqual(
      generateExerciseList(set, 'A', 2).exercises,
    );
  });

  it('builds the id from the factor set and the variant', () => {
    expect(generateExerciseList(FACTOR_SETS[1], 'B', 5).id).toBe('3-4-B');
  });
});
