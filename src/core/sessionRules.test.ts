import { describe, expect, it } from 'vitest';
import { getFactorSet } from './factorSets';
import { generateLaterSessionList } from './laterSessionGenerator';
import { generateExerciseList } from './listGenerator';
import {
  findSessionViolations,
  multiplicationKey,
  setMultiplications,
  sharedPerSessionPair,
} from './sessionRules';
import type { ExerciseList } from './types';

function sessionsFor(setId: '2-5-10' | '3-4' | '6-7-8-9', seed: number): ExerciseList[] {
  const set = getFactorSet(setId);
  const a = generateExerciseList(set, 'A', seed);
  const b = generateLaterSessionList(set, 'B', seed + 1, [a]);
  return [a, b, generateLaterSessionList(set, 'C', seed + 2, [a, b])];
}

function asVariant(list: ExerciseList, variant: string, order: number[]): ExerciseList {
  return {
    ...list,
    id: `${list.factorSetId}-${variant}`,
    variant,
    exercises: order.map((index) => list.exercises[index]),
  };
}

const REVERSED = [9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
const ROTATED = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];

describe('multiplicationKey', () => {
  it('treats a × b and b × a as the same multiplication', () => {
    expect(multiplicationKey(4, 3)).toBe(multiplicationKey(3, 4));
  });
});

describe('setMultiplications', () => {
  it('counts the different multiplications of each difficulty', () => {
    expect(setMultiplications(getFactorSet('2-5-10'))).toHaveLength(27);
    expect(setMultiplications(getFactorSet('3-4'))).toHaveLength(19);
    expect(setMultiplications(getFactorSet('6-7-8-9'))).toHaveLength(34);
  });
});

describe('sharedPerSessionPair', () => {
  it('repeats only what is missing and spreads it between the pairs of sessions', () => {
    expect(sharedPerSessionPair(getFactorSet('2-5-10'))).toEqual([1, 1, 1]);
    expect(sharedPerSessionPair(getFactorSet('3-4'))).toEqual([4, 4, 3]);
    expect(sharedPerSessionPair(getFactorSet('6-7-8-9'))).toEqual([0, 0, 0]);
  });
});

describe('findSessionViolations', () => {
  it('accepts three sessions built by the generators', () => {
    const lists = sessionsFor('3-4', 34);
    expect(findSessionViolations(lists, getFactorSet('3-4'))).toEqual([]);
  });

  it('asks for exactly three sessions in the order A, B, C', () => {
    const [a, b, c] = sessionsFor('3-4', 34);
    const set = getFactorSet('3-4');
    expect(findSessionViolations([a, b], set)).toContain('has 2 sessions instead of 3');
    expect(findSessionViolations([a, c, b], set)).toContain('session 2 uses variant C');
  });

  it('rejects two identical lists', () => {
    const [a, , c] = sessionsFor('3-4', 34);
    const copy = asVariant(a, 'B', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(findSessionViolations([a, copy, c], getFactorSet('3-4'))).toContain(
      '3-4-A and 3-4-B are identical',
    );
  });

  it('rejects a multiplication in three sessions', () => {
    const [a] = sessionsFor('6-7-8-9', 6789);
    const lists = [a, asVariant(a, 'B', REVERSED), asVariant(a, 'C', ROTATED)];
    const key = multiplicationKey(a.exercises[0].factorA, a.exercises[0].factorB);
    expect(findSessionViolations(lists, getFactorSet('6-7-8-9'))).toContain(
      `${key} appears in 3 sessions`,
    );
  });

  it('rejects a repeated multiplication in the same position', () => {
    const [a, b] = sessionsFor('3-4', 34);
    const shared = a.exercises.findIndex((exercise) =>
      b.exercises.some((other) => key(other) === key(exercise)),
    );
    const inB = b.exercises.findIndex((exercise) => key(exercise) === key(a.exercises[shared]));
    const order = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    [order[shared], order[inB]] = [order[inB], order[shared]];
    const moved = asVariant(b, 'B', order);
    expect(findSessionViolations([a, moved], getFactorSet('3-4'))).toContain(
      `${key(a.exercises[shared])} comes back in the same position`,
    );
  });

  it('rejects repeats that are not needed or not spread evenly', () => {
    const set = getFactorSet('6-7-8-9');
    const [a] = sessionsFor('6-7-8-9', 6789);
    const b = asVariant(a, 'B', ROTATED);
    const c = generateLaterSessionList(set, 'C', 1, [a, b]);
    const problems = findSessionViolations([a, b, c], set);
    expect(problems).toContain('uses 20 different multiplications when 30 are possible');
    expect(problems).toContain('repeats are not spread evenly between sessions: 10, 0, 0');
  });
});

function key(exercise: { factorA: number; factorB: number }): string {
  return multiplicationKey(exercise.factorA, exercise.factorB);
}
