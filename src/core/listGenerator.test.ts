import { describe, expect, it } from 'vitest';
import { FACTOR_SETS, OTHER_FACTOR_MAX, OTHER_FACTOR_MIN } from './factorSets';
import { generateExerciseList } from './listGenerator';
import {
  findRuleViolations,
  isTableProduct,
  nearProducts,
  OPTIONS_PER_EXERCISE,
} from './listRules';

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

  it('gives three valid distractors for every table of every group and b from 1 to 10', () => {
    for (const set of FACTOR_SETS) {
      for (const a of set.tables) {
        for (let b = OTHER_FACTOR_MIN; b <= OTHER_FACTOR_MAX; b++) {
          const distractors = nearProducts(a, b);
          expect(distractors.length, `${a} × ${b}`).toBeGreaterThanOrEqual(
            OPTIONS_PER_EXERCISE - 1,
          );
          expect(new Set(distractors).size).toBe(distractors.length);
          for (const value of distractors) {
            expect(value).toBeGreaterThan(0);
            expect(value).not.toBe(a * b);
            expect(isTableProduct(value), `${value} for ${a} × ${b}`).toBe(true);
          }
        }
      }
    }
  });

  it('never goes outside the tables 1 to 10', () => {
    expect(nearProducts(10, 10)).not.toContain(110);
    expect(nearProducts(10, 10)).not.toContain(120);
    expect(nearProducts(5, 9)).not.toContain(55);
    expect(nearProducts(10, 4)).not.toContain(44);
    expect(nearProducts(10, 1)).not.toContain(11);
  });

  it('widens to b ± 3 and then a ± 2 only when the closest neighbours fall short', () => {
    // 10 × 10: only 90 and 80 are close, so 10 × 7 = 70 is added.
    expect(nearProducts(10, 10)).toEqual([90, 80, 70]);
    // 7 × 8 has enough close neighbours, so it never uses 7 × 5 or 5 × 8.
    expect(nearProducts(7, 8)).not.toContain(35);
    expect(nearProducts(7, 8)).not.toContain(40);
  });
});

describe('isTableProduct', () => {
  it('accepts products of two factors from 1 to 10 and rejects the rest', () => {
    for (const value of [1, 7, 10, 49, 56, 72, 90, 100]) {
      expect(isTableProduct(value), String(value)).toBe(true);
    }
    for (const value of [0, 11, 13, 44, 55, 110, 120]) {
      expect(isTableProduct(value), String(value)).toBe(false);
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
