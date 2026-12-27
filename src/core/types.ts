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
  /** Time from the moment the targets were ready until the shot that hit a target. */
  readonly responseMs: number;
  /** Arrows that missed every target before this answer (always 0 in simple mode). */
  readonly missedShots: number;
}

/**
 * How the child shoots in VR: drawing a bow with both hands (immersive) or pointing and
 * pulling the trigger (simple). Desktop and phone always play simple.
 */
export type ShootingMode = 'immersive' | 'simple';

/** In progress while playing; complete after the 10th answer; incomplete if left early. */
export type SessionStatus = 'inProgress' | 'complete' | 'incomplete';

/**
 * Why a session was left early: the child chose "Terminar sesión" in the pause menu (quit),
 * took off the headset or left VR (leftVr), changed the VR shooting mode (modeChange), or
 * the 10 minutes of play ran out (timeUp).
 */
export type EndReason = 'quit' | 'leftVr' | 'modeChange' | 'timeUp';

export interface SessionState {
  /** Id of the fixed list the session was created from. */
  readonly listId: string;
  /** Fixed for the whole session, so every answer was given the same way. */
  readonly shootingMode: ShootingMode;
  readonly exercises: readonly Exercise[];
  readonly answers: readonly AnswerRecord[];
  readonly status: SessionStatus;
  /** Question (1 to 10) the child was on when the session was left early. */
  readonly stoppedAtQuestion?: number;
  /** Only for an incomplete session: why it was left early. */
  readonly endReason?: EndReason;
  /** When the current question appeared; undefined until it is shown. */
  readonly questionShownAt?: number;
  /** Paused time of the current question, left out of its response time. */
  readonly pausedMs: number;
  /** When the current pause started; undefined while the timer runs. */
  readonly pausedAt?: number;
  /** Arrows that missed every target on the current question so far. */
  readonly pendingMisses: number;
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
