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

/** In progress while playing; complete after the 10th answer; incomplete if left early. */
export type SessionStatus = 'inProgress' | 'complete' | 'incomplete';

export interface SessionState {
  /** Id of the fixed list the session was created from. */
  readonly listId: string;
  readonly exercises: readonly Exercise[];
  readonly answers: readonly AnswerRecord[];
  readonly status: SessionStatus;
  /** Question (1 to 10) the child was on when the session was left early. */
  readonly stoppedAtQuestion?: number;
  /** When the current question appeared; undefined until it is shown. */
  readonly questionShownAt?: number;
  /** Paused time of the current question, left out of its response time. */
  readonly pausedMs: number;
  /** When the current pause started; undefined while the timer runs. */
  readonly pausedAt?: number;
}

/** A fixed list of exercises: every child who gets it sees exactly the same questions. */
export interface ExerciseList {
  /** "<factor set>-<variant>", for example "2-5-10-A". Stored as exercise_list. */
  readonly id: string;
  readonly factorSetId: FactorSetId;
  /** "A", "B" or "C": the list for session 1, 2 or 3. */
  readonly variant: string;
  /** Seed used to generate the list, so it can be regenerated and checked. */
  readonly seed: number;
  readonly exercises: readonly Exercise[];
}
