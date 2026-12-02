import type { FactorSetId } from './factorSets';
import { SESSION_VARIANTS } from './sessionRules';
import type { Exercise, ExerciseList } from './types';

// Fixed lists: every child sees exactly these questions and options, in this order. The
// control group gets the same multiplications on paper. There are three per difficulty, one
// per session: A for session 1, B for session 2 and C for session 3. Generated once with
// generateExerciseList (A) and generateLaterSessionList (B, C); exerciseLists.test.ts checks
// they still match their seeds.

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
    id: '2-5-10-B',
    factorSetId: '2-5-10',
    variant: 'B',
    seed: 25102,
    exercises: [
      ex(10, 10, [100, 70, 80, 90]),
      ex(2, 4, [10, 4, 8, 12]),
      ex(2, 3, [10, 3, 8, 6]),
      ex(10, 3, [30, 27, 50, 40]),
      ex(5, 5, [25, 15, 35, 20]),
      ex(5, 1, [4, 10, 6, 5]),
      ex(10, 7, [90, 60, 50, 70]),
      ex(2, 9, [16, 18, 9, 27]),
      ex(2, 5, [15, 14, 10, 8]),
      ex(5, 7, [30, 35, 45, 42]),
    ],
  },
  {
    id: '2-5-10-C',
    factorSetId: '2-5-10',
    variant: 'C',
    seed: 25103,
    exercises: [
      ex(5, 5, [15, 25, 35, 20]),
      ex(10, 9, [90, 100, 81, 80]),
      ex(10, 4, [40, 30, 60, 20]),
      ex(5, 8, [32, 50, 40, 35]),
      ex(10, 5, [60, 70, 40, 50]),
      ex(2, 10, [10, 20, 18, 16]),
      ex(2, 1, [1, 2, 6, 4]),
      ex(2, 2, [8, 2, 4, 6]),
      ex(5, 9, [40, 54, 50, 45]),
      ex(5, 6, [30, 36, 24, 35]),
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
    id: '3-4-B',
    factorSetId: '3-4',
    variant: 'B',
    seed: 342,
    exercises: [
      ex(3, 10, [40, 30, 24, 20]),
      ex(3, 2, [6, 8, 3, 12]),
      ex(3, 1, [3, 4, 6, 2]),
      ex(4, 5, [12, 24, 15, 20]),
      ex(4, 7, [35, 24, 28, 21]),
      ex(3, 3, [15, 9, 12, 6]),
      ex(4, 9, [27, 28, 40, 36]),
      ex(3, 7, [21, 14, 15, 27]),
      ex(4, 4, [8, 16, 12, 24]),
      ex(4, 10, [50, 36, 40, 32]),
    ],
  },
  {
    id: '3-4-C',
    factorSetId: '3-4',
    variant: 'C',
    seed: 343,
    exercises: [
      ex(4, 2, [16, 12, 8, 6]),
      ex(3, 6, [21, 18, 15, 12]),
      ex(3, 8, [24, 18, 30, 16]),
      ex(3, 9, [36, 21, 27, 24]),
      ex(4, 1, [8, 5, 3, 4]),
      ex(3, 7, [21, 24, 28, 15]),
      ex(3, 10, [40, 30, 27, 24]),
      ex(4, 9, [28, 45, 40, 36]),
      ex(4, 3, [8, 12, 20, 15]),
      ex(4, 6, [24, 28, 20, 16]),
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
  {
    id: '6-7-8-9-B',
    factorSetId: '6-7-8-9',
    variant: 'B',
    seed: 67892,
    exercises: [
      ex(7, 3, [21, 18, 24, 28]),
      ex(8, 5, [24, 48, 40, 45]),
      ex(9, 9, [90, 72, 63, 81]),
      ex(6, 9, [45, 54, 60, 42]),
      ex(7, 10, [70, 56, 60, 63]),
      ex(8, 2, [8, 18, 24, 16]),
      ex(6, 10, [60, 70, 54, 50]),
      ex(9, 3, [9, 36, 27, 45]),
      ex(7, 1, [21, 7, 8, 6]),
      ex(6, 2, [14, 24, 12, 6]),
    ],
  },
  {
    id: '6-7-8-9-C',
    factorSetId: '6-7-8-9',
    variant: 'C',
    seed: 67893,
    exercises: [
      ex(9, 4, [40, 32, 54, 36]),
      ex(8, 10, [72, 80, 64, 90]),
      ex(7, 8, [42, 56, 70, 63]),
      ex(6, 5, [25, 36, 30, 24]),
      ex(9, 2, [16, 18, 27, 36]),
      ex(6, 4, [24, 18, 30, 20]),
      ex(9, 10, [90, 100, 81, 72]),
      ex(8, 8, [56, 48, 80, 64]),
      ex(8, 3, [24, 27, 16, 32]),
      ex(7, 9, [70, 49, 63, 72]),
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

/** The list of a difficulty for session 1, 2 or 3. */
export function listForSession(factorSetId: FactorSetId, session: number): ExerciseList {
  const variant = SESSION_VARIANTS[session - 1];
  if (!Number.isInteger(session) || !variant) {
    throw new Error(`Unknown session ${session}`);
  }
  return getExerciseList(`${factorSetId}-${variant}`);
}
