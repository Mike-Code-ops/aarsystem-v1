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
      ex(10, 1, [9, 30, 20, 10]),
      ex(2, 6, [16, 12, 10, 18]),
      ex(10, 6, [60, 70, 54, 80]),
      ex(5, 4, [25, 30, 20, 24]),
      ex(10, 8, [60, 80, 72, 100]),
      ex(2, 8, [14, 18, 20, 16]),
      ex(5, 10, [45, 40, 60, 50]),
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
      ex(4, 10, [36, 40, 32, 50]),
      ex(3, 8, [24, 30, 27, 18]),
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
