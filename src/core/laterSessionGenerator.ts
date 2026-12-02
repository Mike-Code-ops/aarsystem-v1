import type { FactorSet } from './factorSets';
import { answerPositions, buildExercise } from './listGenerator';
import { EXERCISES_PER_LIST, findRuleViolations } from './listRules';
import { createSeededRandom, shuffle } from './random';
import {
  exerciseKey,
  multiplicationKey,
  setMultiplications,
  sessionPairs,
  SESSIONS_PER_FACTOR_SET,
  sharedPerSessionPair,
} from './sessionRules';
import type { ExerciseList, RandomFn } from './types';

const MAX_ATTEMPTS = 5000;
const MAX_ORDER_ATTEMPTS = 50;
const NEXT_SESSION_ATTEMPTS = 300;

type Factors = readonly [number, number];

/**
 * Builds the list of a later session (B, C) from a seed, given the lists of the earlier
 * sessions. It repeats only the multiplications that sharedPerSessionPair asks for, never
 * one already used twice, and never in the place it had before. Like the session 1
 * generator, it only writes data once; the tests regenerate it to check the stored lists.
 */
export function generateLaterSessionList(
  set: FactorSet,
  variant: string,
  seed: number,
  earlier: readonly ExerciseList[],
): ExerciseList {
  const list = searchList(set, variant, seed, earlier, MAX_ATTEMPTS, true);
  if (!list) {
    throw new Error(`Could not build list ${set.id}-${variant} from seed ${seed}`);
  }
  return list;
}

function searchList(
  set: FactorSet,
  variant: string,
  seed: number,
  earlier: readonly ExerciseList[],
  attempts: number,
  checkNext: boolean,
): ExerciseList | undefined {
  const random = createSeededRandom(seed);
  const shared = sharedWithEarlier(set, earlier.length);
  for (let attempt = 0; attempt < attempts; attempt++) {
    const list = tryBuild(set, variant, seed, earlier, shared, random);
    if (
      list &&
      findRuleViolations(list, set).length === 0 &&
      (!checkNext || nextSessionFits(set, seed, [...earlier, list]))
    ) {
      return list;
    }
  }
  return undefined;
}

/** A list is only kept if the following session can still meet every rule after it. */
function nextSessionFits(set: FactorSet, seed: number, lists: readonly ExerciseList[]): boolean {
  if (lists.length >= SESSIONS_PER_FACTOR_SET) {
    return true;
  }
  return searchList(set, 'next', seed + 1, lists, NEXT_SESSION_ATTEMPTS, false) !== undefined;
}

function tryBuild(
  set: FactorSet,
  variant: string,
  seed: number,
  earlier: readonly ExerciseList[],
  shared: readonly number[],
  random: RandomFn,
): ExerciseList | undefined {
  const picked = pickMultiplications(set, earlier, shared, random);
  const factors = picked && orientToTables(picked, set, random);
  const ordered = factors && orderAwayFromEarlierPlaces(factors, earlier, random);
  if (!ordered) {
    return undefined;
  }
  const positions = answerPositions(random);
  const exercises = ordered.map(([a, b], index) => buildExercise(a, b, positions[index], random));
  return { id: `${set.id}-${variant}`, factorSetId: set.id, variant, seed, exercises };
}

/** How many multiplications this session shares with each earlier session. */
function sharedWithEarlier(set: FactorSet, session: number): number[] {
  const targets = sharedPerSessionPair(set);
  const shared: number[] = [];
  sessionPairs().forEach(([first, later], index) => {
    if (later === session) {
      shared[first] = targets[index];
    }
  });
  return shared;
}

function pickMultiplications(
  set: FactorSet,
  earlier: readonly ExerciseList[],
  shared: readonly number[],
  random: RandomFn,
): Factors[] | undefined {
  const timesUsed = new Map<string, number>();
  for (const key of earlier.flatMap((list) => list.exercises.map(exerciseKey))) {
    timesUsed.set(key, (timesUsed.get(key) ?? 0) + 1);
  }
  const picked: string[] = [];
  for (const [index, list] of earlier.entries()) {
    const usedOnce = list.exercises.map(exerciseKey).filter((key) => timesUsed.get(key) === 1);
    if (usedOnce.length < shared[index]) {
      return undefined;
    }
    picked.push(...shuffle(usedOnce, random).slice(0, shared[index]));
  }
  const unused = setMultiplications(set).filter((key) => !timesUsed.has(key));
  picked.push(...shuffle(unused, random).slice(0, EXERCISES_PER_LIST - picked.length));
  const left = unused.filter((key) => !picked.includes(key));
  const fits =
    picked.length === EXERCISES_PER_LIST &&
    picked.filter(isTimesOne).length <= 1 &&
    leavesEnoughForLater(set, earlier.length, left);
  return fits ? picked.map(toFactors) : undefined;
}

/**
 * Later sessions take one × 1 at most each, so the unused multiplications left must still
 * fill their new slots without a second × 1 in any of them.
 */
function leavesEnoughForLater(set: FactorSet, session: number, left: readonly string[]): boolean {
  const targets = sharedPerSessionPair(set);
  let needed = 0;
  for (let later = session + 1; later < SESSIONS_PER_FACTOR_SET; later++) {
    const shared = sessionPairs().reduce(
      (sum, [, pairLater], index) => (pairLater === later ? sum + targets[index] : sum),
      0,
    );
    needed += EXERCISES_PER_LIST - shared;
  }
  const timesOne = left.filter(isTimesOne).length;
  const laterSessions = SESSIONS_PER_FACTOR_SET - session - 1;
  return left.length - timesOne + Math.min(timesOne, laterSessions) >= needed;
}

function isTimesOne(key: string): boolean {
  return toFactors(key).includes(1);
}

/**
 * Puts a table first in each multiplication, so every table gets a fair share as in
 * session 1 (counts differ by one at most). When both factors are tables, the table with
 * fewer exercises so far gets it.
 */
function orientToTables(
  factors: readonly Factors[],
  set: FactorSet,
  random: RandomFn,
): Factors[] | undefined {
  const counts = new Map(set.tables.map((table) => [table, 0]));
  const choices = shuffle(factors, random)
    .map((pair) => ({ pair, tables: [...new Set(pair.filter((f) => set.tables.includes(f)))] }))
    .sort((x, y) => x.tables.length - y.tables.length);
  const oriented = choices.map(({ pair, tables }): Factors => {
    const table = tables.reduce((best, t) =>
      (counts.get(t) ?? 0) < (counts.get(best) ?? 0) ? t : best,
    );
    counts.set(table, (counts.get(table) ?? 0) + 1);
    return [table, pair[0] === table ? pair[1] : pair[0]];
  });
  const values = [...counts.values()];
  return Math.max(...values) - Math.min(...values) <= 1 ? oriented : undefined;
}

function orderAwayFromEarlierPlaces(
  factors: readonly Factors[],
  earlier: readonly ExerciseList[],
  random: RandomFn,
): Factors[] | undefined {
  const earlierPlaces = new Set(
    earlier.flatMap((list) => list.exercises.map((e, index) => `${exerciseKey(e)}@${index}`)),
  );
  for (let attempt = 0; attempt < MAX_ORDER_ATTEMPTS; attempt++) {
    const order = shuffle(factors, random);
    const clash = order.some(([a, b], index) =>
      earlierPlaces.has(`${multiplicationKey(a, b)}@${index}`),
    );
    if (!clash) {
      return order;
    }
  }
  return undefined;
}

function toFactors(key: string): Factors {
  const [a, b] = key.split('×').map(Number);
  return [a, b];
}
