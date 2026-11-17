import type { Exercise, RandomFn } from './types';

export const MIN_FACTOR = 2;
export const MAX_FACTOR = 9;
export const OPTION_COUNT = 4;

export function randomInt(min: number, max: number, random: RandomFn): number {
  const span = max - min + 1;
  // Guards against a random source that returns exactly 1.
  return min + Math.min(Math.floor(random() * span), span - 1);
}

export function generateExercise(random: RandomFn): Exercise {
  const factorA = randomInt(MIN_FACTOR, MAX_FACTOR, random);
  const factorB = randomInt(MIN_FACTOR, MAX_FACTOR, random);
  const answer = factorA * factorB;
  return { factorA, factorB, answer, options: buildOptions(answer, random) };
}

export function generateExercises(count: number, random: RandomFn): Exercise[] {
  return Array.from({ length: count }, () => generateExercise(random));
}

function buildOptions(answer: number, random: RandomFn): number[] {
  const candidates = tableProducts().filter((product) => product !== answer);
  const options = pickDistinct(candidates, OPTION_COUNT - 1, random);
  options.splice(randomInt(0, options.length, random), 0, answer);
  return options;
}

// Distractors come from the multiplication table itself so they stay plausible.
function tableProducts(): number[] {
  const products = new Set<number>();
  for (let a = MIN_FACTOR; a <= MAX_FACTOR; a++) {
    for (let b = MIN_FACTOR; b <= MAX_FACTOR; b++) {
      products.add(a * b);
    }
  }
  return [...products];
}

function pickDistinct(pool: readonly number[], count: number, random: RandomFn): number[] {
  const remaining = [...pool];
  const picked: number[] = [];
  while (picked.length < count && remaining.length > 0) {
    const [value] = remaining.splice(randomInt(0, remaining.length - 1, random), 1);
    picked.push(value);
  }
  return picked;
}
