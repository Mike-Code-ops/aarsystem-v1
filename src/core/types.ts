/** Returns a number in [0, 1), like Math.random. Injected so the logic can be tested. */
export type RandomFn = () => number;

export interface Exercise {
  readonly factorA: number;
  readonly factorB: number;
  readonly answer: number;
  readonly options: readonly number[];
}

export interface AnswerRecord {
  readonly exercise: Exercise;
  readonly chosen: number;
  readonly isCorrect: boolean;
}

export interface SessionState {
  readonly exercises: readonly Exercise[];
  readonly answers: readonly AnswerRecord[];
}
