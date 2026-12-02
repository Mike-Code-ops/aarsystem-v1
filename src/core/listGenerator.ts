import { OTHER_FACTOR_MAX, OTHER_FACTOR_MIN, type FactorSet } from './factorSets';
import {
  EXERCISES_PER_LIST,
  MAX_SAME_POSITION_IN_A_ROW,
  OPTIONS_PER_EXERCISE,
  findRuleViolations,
  longestRun,
  nearProducts,
} from './listRules';
import { createSeededRandom, randomInt, shuffle } from './random';
import { multiplicationKey } from './sessionRules';
import type { Exercise, ExerciseList, RandomFn } from './types';

const MAX_SHUFFLE_ATTEMPTS = 100;

/**
 * Builds the session 1 list from a seed. Used once to write the data in exerciseLists.ts
 * and by the tests to prove that the stored lists can be regenerated. Never called while
 * playing. Later sessions use generateLaterSessionList.
 */
export function generateExerciseList(set: FactorSet, variant: string, seed: number): ExerciseList {
  const list = buildExerciseList(set, variant, seed, createSeededRandom(seed));
  const problems = findRuleViolations(list, set);
  if (problems.length > 0) {
    throw new Error(`Generated list ${list.id} breaks the rules: ${problems.join('; ')}`);
  }
  return list;
}

export function buildExerciseList(
  set: FactorSet,
  variant: string,
  seed: number,
  random: RandomFn,
): ExerciseList {
  const tables = shuffle(spreadTables(set.tables), random);
  const positions = answerPositions(random);
  const usedPairs = new Set<string>();
  let usedOne = false;

  const exercises = tables.map((table, index): Exercise => {
    const candidates = range(OTHER_FACTOR_MIN, OTHER_FACTOR_MAX).filter(
      (other) => !usedPairs.has(multiplicationKey(table, other)) && !(other === 1 && usedOne),
    );
    const other = candidates[randomInt(0, candidates.length - 1, random)];
    usedPairs.add(multiplicationKey(table, other));
    usedOne ||= other === 1;
    return buildExercise(table, other, positions[index], random);
  });
  return { id: `${set.id}-${variant}`, factorSetId: set.id, variant, seed, exercises };
}

export function buildExercise(
  factorA: number,
  factorB: number,
  answerPosition: number,
  random: RandomFn,
): Exercise {
  const answer = factorA * factorB;
  const options = shuffle(nearProducts(factorA, factorB), random).slice(
    0,
    OPTIONS_PER_EXERCISE - 1,
  );
  options.splice(answerPosition, 0, answer);
  return { factorA, factorB, answer, options };
}

/** Repeats the tables in turn until there are enough, so every table gets a fair share. */
function spreadTables(tables: readonly number[]): number[] {
  return Array.from({ length: EXERCISES_PER_LIST }, (_, index) => tables[index % tables.length]);
}

/** Every position at least twice, and never the same one three times in a row. */
export function answerPositions(random: RandomFn): number[] {
  const allPositions = range(0, OPTIONS_PER_EXERCISE - 1);
  const base = [...allPositions, ...allPositions];
  const extra = shuffle(allPositions, random).slice(0, EXERCISES_PER_LIST - base.length);
  base.push(...extra);
  for (let attempt = 0; attempt < MAX_SHUFFLE_ATTEMPTS; attempt++) {
    const positions = shuffle(base, random);
    if (longestRun(positions) <= MAX_SAME_POSITION_IN_A_ROW) {
      return positions;
    }
  }
  throw new Error('Could not spread the answer positions');
}

export function range(min: number, max: number): number[] {
  return Array.from({ length: max - min + 1 }, (_, index) => min + index);
}
