import { OTHER_FACTOR_MAX, OTHER_FACTOR_MIN, type FactorSet } from './factorSets';
import { EXERCISES_PER_LIST, findRuleViolations } from './listRules';
import type { Exercise, ExerciseList } from './types';

/** One fixed list per session: variant A is session 1, B is session 2 and C is session 3. */
export const SESSION_VARIANTS = ['A', 'B', 'C'] as const;
export const SESSIONS_PER_FACTOR_SET = SESSION_VARIANTS.length;
/** A multiplication may come back in a later session, but in two sessions at most. */
export const MAX_SESSIONS_PER_MULTIPLICATION = 2;

/** a × b and b × a are the same multiplication. */
export function multiplicationKey(a: number, b: number): string {
  return a < b ? `${a}×${b}` : `${b}×${a}`;
}

export function exerciseKey(exercise: Exercise): string {
  return multiplicationKey(exercise.factorA, exercise.factorB);
}

/** Every different multiplication the set allows: one of its tables times 1 to 10. */
export function setMultiplications(set: FactorSet): string[] {
  const keys = new Set<string>();
  for (const table of set.tables) {
    for (let other = OTHER_FACTOR_MIN; other <= OTHER_FACTOR_MAX; other++) {
      keys.add(multiplicationKey(table, other));
    }
  }
  return [...keys];
}

/**
 * How many multiplications each pair of sessions must share. Repeats are only used when
 * the set has fewer multiplications than the sessions need, and they are spread evenly:
 * pairs in the order (1, 2), (1, 3), (2, 3) and the earlier pairs take the remainder.
 */
export function sharedPerSessionPair(set: FactorSet): number[] {
  const slots = SESSIONS_PER_FACTOR_SET * EXERCISES_PER_LIST;
  const repeats = slots - Math.min(setMultiplications(set).length, slots);
  const pairs = sessionPairs().length;
  return sessionPairs().map(
    (_, index) => Math.floor(repeats / pairs) + (index < repeats % pairs ? 1 : 0),
  );
}

/** Pairs of session indexes ordered by the later session: (0, 1), (0, 2), (1, 2). */
export function sessionPairs(): [number, number][] {
  const pairs: [number, number][] = [];
  for (let later = 1; later < SESSIONS_PER_FACTOR_SET; later++) {
    for (let earlier = 0; earlier < later; earlier++) {
      pairs.push([earlier, later]);
    }
  }
  return pairs;
}

/** Checks the lists of one set, in session order. Empty means every rule holds. */
export function findSessionViolations(lists: readonly ExerciseList[], set: FactorSet): string[] {
  const problems: string[] = [];
  if (lists.length !== SESSIONS_PER_FACTOR_SET) {
    problems.push(`has ${lists.length} sessions instead of ${SESSIONS_PER_FACTOR_SET}`);
  }
  lists.forEach((list, index) => {
    if (list.variant !== SESSION_VARIANTS[index]) {
      problems.push(`session ${index + 1} uses variant ${list.variant}`);
    }
    problems.push(...findRuleViolations(list, set).map((problem) => `${list.id}: ${problem}`));
  });
  problems.push(
    ...identicalLists(lists),
    ...repeatViolations(lists),
    ...spreadViolations(lists, set),
  );
  return problems;
}

function identicalLists(lists: readonly ExerciseList[]): string[] {
  const problems: string[] = [];
  sessionPairs()
    .filter(([, later]) => later < lists.length)
    .forEach(([earlier, later]) => {
      if (JSON.stringify(lists[earlier].exercises) === JSON.stringify(lists[later].exercises)) {
        problems.push(`${lists[earlier].id} and ${lists[later].id} are identical`);
      }
    });
  return problems;
}

function repeatViolations(lists: readonly ExerciseList[]): string[] {
  const problems: string[] = [];
  for (const [key, places] of placesByMultiplication(lists)) {
    if (places.length > MAX_SESSIONS_PER_MULTIPLICATION) {
      problems.push(`${key} appears in ${places.length} sessions`);
    }
    const positions = places.map((place) => place.position);
    if (new Set(positions).size !== positions.length) {
      problems.push(`${key} comes back in the same position`);
    }
  }
  return problems;
}

function spreadViolations(lists: readonly ExerciseList[], set: FactorSet): string[] {
  if (lists.length !== SESSIONS_PER_FACTOR_SET) {
    return [];
  }
  const problems: string[] = [];
  const used = placesByMultiplication(lists).size;
  const possible = Math.min(setMultiplications(set).length, lists.length * EXERCISES_PER_LIST);
  if (used < possible) {
    problems.push(`uses ${used} different multiplications when ${possible} are possible`);
  }
  const shared = sessionPairs().map(([earlier, later]) =>
    sharedCount(lists[earlier], lists[later]),
  );
  if (Math.max(...shared) - Math.min(...shared) > 1) {
    problems.push(`repeats are not spread evenly between sessions: ${shared.join(', ')}`);
  }
  return problems;
}

export function sharedCount(first: ExerciseList, second: ExerciseList): number {
  const keys = new Set(first.exercises.map(exerciseKey));
  return second.exercises.filter((exercise) => keys.has(exerciseKey(exercise))).length;
}

interface Place {
  readonly session: number;
  readonly position: number;
}

function placesByMultiplication(lists: readonly ExerciseList[]): Map<string, Place[]> {
  const places = new Map<string, Place[]>();
  lists.forEach((list, session) =>
    list.exercises.forEach((exercise, position) => {
      const key = exerciseKey(exercise);
      places.set(key, [...(places.get(key) ?? []), { session, position }]);
    }),
  );
  return places;
}
