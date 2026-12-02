import { describe, expect, it } from 'vitest';
import { EXERCISE_LISTS, getExerciseList, listForSession } from './exerciseLists';
import { FACTOR_SETS, getFactorSet } from './factorSets';
import { generateLaterSessionList } from './laterSessionGenerator';
import { generateExerciseList } from './listGenerator';
import { findRuleViolations, isTableProduct, nearProducts } from './listRules';
import { findSessionViolations, SESSION_VARIANTS } from './sessionRules';
import type { ExerciseList } from './types';

function sessionsOf(factorSetId: string): ExerciseList[] {
  return EXERCISE_LISTS.filter((list) => list.factorSetId === factorSetId);
}

describe('EXERCISE_LISTS', () => {
  it('has unique ids', () => {
    const ids = EXERCISE_LISTS.map((list) => list.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('has three lists per difficulty, A, B and C in session order', () => {
    expect(EXERCISE_LISTS).toHaveLength(FACTOR_SETS.length * 3);
    for (const set of FACTOR_SETS) {
      expect(sessionsOf(set.id).map((list) => list.variant)).toEqual([...SESSION_VARIANTS]);
    }
  });

  it.each(FACTOR_SETS)('$label: the three sessions follow the rules between sessions', (set) => {
    expect(findSessionViolations(sessionsOf(set.id), set)).toEqual([]);
  });

  it('keeps the session 1 lists as they were', () => {
    expect(getExerciseList('2-5-10-A').exercises[0]).toEqual({
      factorA: 2,
      factorB: 7,
      answer: 14,
      options: [14, 16, 10, 18],
    });
    expect(getExerciseList('3-4-A').seed).toBe(34);
    expect(getExerciseList('6-7-8-9-A').exercises[9].options).toEqual([54, 32, 42, 48]);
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
    const sessions = sessionsOf(list.factorSetId);
    const earlier = sessions.slice(0, sessions.indexOf(list));
    const generated =
      earlier.length === 0
        ? generateExerciseList(set, list.variant, list.seed)
        : generateLaterSessionList(set, list.variant, list.seed, earlier);
    expect(generated).toEqual(list);
  });
});

describe('listForSession', () => {
  it('gives list A, B or C for sessions 1, 2 and 3', () => {
    for (const set of FACTOR_SETS) {
      expect([1, 2, 3].map((session) => listForSession(set.id, session).id)).toEqual([
        `${set.id}-A`,
        `${set.id}-B`,
        `${set.id}-C`,
      ]);
    }
  });

  it('rejects sessions that do not exist', () => {
    expect(() => listForSession('3-4', 0)).toThrow();
    expect(() => listForSession('3-4', 4)).toThrow();
    expect(() => listForSession('3-4', 1.5)).toThrow();
  });
});

describe('getExerciseList', () => {
  it('finds a list by id and rejects unknown ids', () => {
    expect(getExerciseList('3-4-A').factorSetId).toBe('3-4');
    expect(() => getExerciseList('3-4-Z')).toThrow();
  });
});
