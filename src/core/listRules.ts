import { OTHER_FACTOR_MAX, OTHER_FACTOR_MIN, type FactorSet } from './factorSets';
import type { Exercise, ExerciseList } from './types';

export const EXERCISES_PER_LIST = 10;
export const OPTIONS_PER_EXERCISE = 4;
/** Each answer position (0 to 3) must appear at least this many times in a list. */
export const MIN_USES_PER_POSITION = 2;
/** The answer must not sit in the same position more than this many times in a row. */
export const MAX_SAME_POSITION_IN_A_ROW = 2;

/** Products next to a × b: same table (b ± 1, b ± 2) or neighbour factor (a ± 1). */
export function nearProducts(factorA: number, factorB: number): number[] {
  const answer = factorA * factorB;
  const candidates = [
    factorA * (factorB + 1),
    factorA * (factorB - 1),
    factorA * (factorB + 2),
    factorA * (factorB - 2),
    (factorA + 1) * factorB,
    (factorA - 1) * factorB,
  ];
  return [...new Set(candidates)].filter((value) => value > 0 && value !== answer);
}

/** Returns every broken rule; an empty array means the list is valid. */
export function findRuleViolations(list: ExerciseList, set: FactorSet): string[] {
  const problems: string[] = [];
  const { exercises } = list;
  if (list.factorSetId !== set.id) {
    problems.push(`list ${list.id} belongs to ${list.factorSetId}, not ${set.id}`);
  }
  if (list.id !== `${set.id}-${list.variant}`) {
    problems.push(`id ${list.id} does not follow <factor set>-<variant>`);
  }
  if (exercises.length !== EXERCISES_PER_LIST) {
    problems.push(`has ${exercises.length} exercises instead of ${EXERCISES_PER_LIST}`);
  }
  exercises.forEach((exercise, index) =>
    problems.push(...exerciseViolations(exercise, set).map((p) => `#${index + 1}: ${p}`)),
  );
  problems.push(...listViolations(exercises, set));
  return problems;
}

function exerciseViolations(exercise: Exercise, set: FactorSet): string[] {
  const { factorA, factorB, answer, options } = exercise;
  const problems: string[] = [];
  if (!set.tables.includes(factorA)) {
    problems.push(`factorA ${factorA} is not one of the tables ${set.tables.join(', ')}`);
  }
  if (!Number.isInteger(factorB) || factorB < OTHER_FACTOR_MIN || factorB > OTHER_FACTOR_MAX) {
    problems.push(`factorB ${factorB} is outside ${OTHER_FACTOR_MIN}-${OTHER_FACTOR_MAX}`);
  }
  if (answer !== factorA * factorB) {
    problems.push(`answer ${answer} is not ${factorA} × ${factorB}`);
  }
  if (options.length !== OPTIONS_PER_EXERCISE || new Set(options).size !== options.length) {
    problems.push(`options ${options.join(', ')} are not ${OPTIONS_PER_EXERCISE} distinct values`);
  }
  if (options.filter((option) => option === answer).length !== 1) {
    problems.push('the answer is not among the options exactly once');
  }
  const near = nearProducts(factorA, factorB);
  const farDistractors = options.filter((option) => option !== answer && !near.includes(option));
  if (farDistractors.length > 0) {
    problems.push(`distractors ${farDistractors.join(', ')} are not near ${answer}`);
  }
  return problems;
}

function listViolations(exercises: readonly Exercise[], set: FactorSet): string[] {
  const problems: string[] = [];
  const pairs = exercises.map(({ factorA, factorB }) =>
    [factorA, factorB].sort((x, y) => x - y).join('×'),
  );
  if (new Set(pairs).size !== pairs.length) {
    problems.push('has repeated exercises (a × b and b × a count as the same)');
  }
  const missingTables = set.tables.filter(
    (table) => !exercises.some((exercise) => exercise.factorA === table),
  );
  if (missingTables.length > 0) {
    problems.push(`does not use the tables ${missingTables.join(', ')}`);
  }
  if (exercises.filter((exercise) => exercise.factorB === 1).length > 1) {
    problems.push('has more than one multiplication by 1');
  }
  const positions = exercises.map((exercise) => exercise.options.indexOf(exercise.answer));
  for (let position = 0; position < OPTIONS_PER_EXERCISE; position++) {
    const uses = positions.filter((value) => value === position).length;
    if (uses < MIN_USES_PER_POSITION) {
      problems.push(`answer appears in position ${position + 1} only ${uses} times`);
    }
  }
  if (longestRun(positions) > MAX_SAME_POSITION_IN_A_ROW) {
    problems.push('answer stays in the same position too many times in a row');
  }
  return problems;
}

export function longestRun(values: readonly number[]): number {
  let longest = 0;
  let current = 0;
  values.forEach((value, index) => {
    current = index > 0 && values[index - 1] === value ? current + 1 : 1;
    longest = Math.max(longest, current);
  });
  return longest;
}
