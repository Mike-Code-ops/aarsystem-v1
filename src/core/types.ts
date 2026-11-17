import type { FactorSetId } from './factorSets';

/** Returns a number in [0, 1), like Math.random. Injected so the logic can be tested. */
export type RandomFn = () => number;

/** Returns the current time in milliseconds. Injected so response times can be tested. */
export type Clock = () => number;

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
  /** Time from the moment the question appeared until the shot. */
  readonly responseMs: number;
}

export interface SessionState {
  /** Id of the fixed list the session was created from. */
  readonly listId: string;
  readonly exercises: readonly Exercise[];
  readonly answers: readonly AnswerRecord[];
  /** When the current question appeared; undefined until it is shown. */
  readonly questionShownAt?: number;
}

/** A fixed list of exercises: every child who gets it sees exactly the same questions. */
export interface ExerciseList {
  /** "<factor set>-<variant>", for example "2-5-10-A". Stored as exercise_list. */
  readonly id: string;
  readonly factorSetId: FactorSetId;
  /** "A", "B"... More variants can be added later, one per session number. */
  readonly variant: string;
  /** Seed used to generate the list, so it can be regenerated and checked. */
  readonly seed: number;
  readonly exercises: readonly Exercise[];
}
