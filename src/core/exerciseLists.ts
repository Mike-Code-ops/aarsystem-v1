import type { FactorSetId } from './factorSets';
import type { Exercise, ExerciseList } from './types';

// Fixed lists: every child sees exactly these questions and options, in this order. The
// control group gets the same multiplications on paper. Generated once with
// generateExerciseList(set, variant, seed); exerciseLists.test.ts checks they still match.

function ex(factorA: number, factorB: number, options: readonly number[]): Exercise {
  return { factorA, factorB, answer: factorA * factorB, options };
}

export const EXERCISE_LISTS: readonly ExerciseList[] = [
  {
    id: '2-5-10-A',
    factorSetId: '2-5-10',
    variant: 'A',
    seed: 2510,
    exercises: [
      ex(2, 7, [14, 16, 10, 18]),
      ex(5, 3, [10, 20, 15, 18]),
      ex(2, 5, [6, 10, 15, 12]),
      ex(10, 1, [11, 20, 9, 10]),
      ex(2, 2, [2, 4, 6, 8]),
      ex(10, 4, [40, 50, 20, 44]),
      ex(5, 10, [45, 40, 50, 60]),
      ex(10, 10, [110, 100, 80, 120]),
      ex(2, 3, [2, 3, 4, 6]),
      ex(5, 9, [54, 40, 55, 45]),
    ],
  },
  {
    id: '3-4-A',
    factorSetId: '3-4',
    variant: 'A',
    seed: 34,
    exercises: [
      ex(3, 2, [8, 12, 3, 6]),
      ex(4, 3, [12, 16, 15, 4]),
      ex(4, 5, [24, 12, 20, 25]),
      ex(4, 6, [16, 28, 32, 24]),
      ex(4, 8, [36, 24, 32, 40]),
      ex(3, 5, [20, 15, 9, 18]),
      ex(3, 1, [4, 6, 9, 3]),
      ex(3, 6, [18, 24, 21, 12]),
      ex(4, 10, [44, 40, 48, 36]),
      ex(3, 7, [21, 28, 15, 24]),
    ],
  },
  {
    id: '6-7-8-9-A',
    factorSetId: '6-7-8-9',
    variant: 'A',
    seed: 6789,
    exercises: [
      ex(6, 7, [49, 36, 30, 42]),
      ex(9, 5, [45, 63, 50, 27]),
      ex(6, 3, [18, 6, 15, 21]),
      ex(8, 4, [48, 16, 28, 32]),
      ex(6, 6, [24, 42, 36, 48]),
      ex(7, 2, [14, 21, 16, 28]),
      ex(7, 4, [14, 28, 42, 35]),
      ex(7, 5, [28, 35, 21, 40]),
      ex(9, 8, [80, 90, 72, 64]),
      ex(8, 6, [54, 32, 42, 48]),
    ],
  },
];

export function getExerciseList(id: string): ExerciseList {
  const list = EXERCISE_LISTS.find((candidate) => candidate.id === id);
  if (!list) {
    throw new Error(`Unknown exercise list ${id}`);
  }
  return list;
}

/** For now every session uses variant A; later variants can follow the session number. */
export function listForFactorSet(factorSetId: FactorSetId): ExerciseList {
  return getExerciseList(`${factorSetId}-A`);
}
