import { describe, expect, it } from 'vitest';
import { EXERCISE_LISTS, getExerciseList, listForFactorSet } from './exerciseLists';
import { FACTOR_SETS, getFactorSet } from './factorSets';
import { generateExerciseList } from './listGenerator';
import { findRuleViolations, isTableProduct, nearProducts } from './listRules';

describe('EXERCISE_LISTS', () => {
  it('has unique ids', () => {
    const ids = EXERCISE_LISTS.map((list) => list.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('has a list for every factor set', () => {
    for (const set of FACTOR_SETS) {
      expect(listForFactorSet(set.id).factorSetId).toBe(set.id);
    }
  });

  it.each(EXERCISE_LISTS)('$id follows every rule', (list) => {
    expect(findRuleViolations(list, getFactorSet(list.factorSetId))).toEqual([]);
  });

  it.each(EXERCISE_LISTS)('$id has 10 exercises with the expected factors', (list) => {
    const { tables } = getFactorSet(list.factorSetId);
    expect(list.exercises).toHaveLength(10);
    for (const { factorA, factorB, answer } of list.exercises) {
      expect(tables).toContain(factorA);
      expect(factorB).toBeGreaterThanOrEqual(1);
      expect(factorB).toBeLessThanOrEqual(10);
      expect(answer).toBe(factorA * factorB);
    }
  });

  it.each(EXERCISE_LISTS)('$id has no repeated pairs and at most one × 1', (list) => {
    const pairs = list.exercises.map(({ factorA, factorB }) =>
      [factorA, factorB].sort((a, b) => a - b).join('×'),
    );
    expect(new Set(pairs).size).toBe(10);
    expect(list.exercises.filter(({ factorB }) => factorB === 1).length).toBeLessThanOrEqual(1);
  });

  it.each(EXERCISE_LISTS)(
    '$id only uses near, positive, distinct distractors from the tables 1 to 10',
    (list) => {
      for (const { factorA, factorB, answer, options } of list.exercises) {
        expect(new Set(options).size).toBe(4);
        expect(options.filter((option) => option === answer)).toHaveLength(1);
        const near = nearProducts(factorA, factorB);
        for (const option of options.filter((value) => value !== answer)) {
          expect(option).toBeGreaterThan(0);
          expect(near).toContain(option);
          expect(isTableProduct(option), `${option} in ${factorA} × ${factorB}`).toBe(true);
        }
      }
    },
  );

  it.each(EXERCISE_LISTS)('$id puts the answer in every position', (list) => {
    const positions = new Set(list.exercises.map((e) => e.options.indexOf(e.answer)));
    expect([...positions].sort()).toEqual([0, 1, 2, 3]);
  });

  it.each(EXERCISE_LISTS)('$id is exactly what its seed generates', (list) => {
    const set = getFactorSet(list.factorSetId);
    expect(generateExerciseList(set, list.variant, list.seed)).toEqual(list);
  });
});

describe('getExerciseList', () => {
  it('finds a list by id and rejects unknown ids', () => {
    expect(getExerciseList('3-4-A').factorSetId).toBe('3-4');
    expect(() => getExerciseList('3-4-Z')).toThrow();
  });
});
