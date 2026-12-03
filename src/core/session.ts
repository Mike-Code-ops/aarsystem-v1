import type {
  AnswerRecord,
  Clock,
  EndReason,
  Exercise,
  ExerciseList,
  SessionState,
  ShootingMode,
} from './types';

export const QUESTIONS_PER_SESSION = 10;

export function createSession(
  list: ExerciseList,
  shootingMode: ShootingMode = 'simple',
): SessionState {
  if (list.exercises.length !== QUESTIONS_PER_SESSION) {
    throw new Error(
      `A session needs ${QUESTIONS_PER_SESSION} exercises, list ${list.id} has ${list.exercises.length}`,
    );
  }
  return {
    listId: list.id,
    shootingMode,
    exercises: [...list.exercises],
    answers: [],
    status: 'inProgress',
    pausedMs: 0,
    pendingMisses: 0,
  };
}

/** True once the session takes no more answers: complete or left early. */
export function isFinished(state: SessionState): boolean {
  return state.status !== 'inProgress';
}

export function currentExercise(state: SessionState): Exercise | undefined {
  return isFinished(state) ? undefined : state.exercises[state.answers.length];
}

/** 1-based number of the question on screen. */
export function currentQuestionNumber(state: SessionState): number {
  return Math.min(state.answers.length + 1, state.exercises.length);
}

export function correctCount(state: SessionState): number {
  return state.answers.filter((record) => record.isCorrect).length;
}

/** Starts the response timer: call it when the current question appears on screen. */
export function markQuestionShown(state: SessionState, clock: Clock): SessionState {
  assertInProgress(state);
  return {
    ...state,
    questionShownAt: clock(),
    pausedMs: 0,
    pausedAt: undefined,
    pendingMisses: 0,
  };
}

export function submitAnswer(state: SessionState, chosen: number, clock: Clock): SessionState {
  const exercise = currentExercise(state);
  if (!exercise) {
    throw new Error('The session is already finished');
  }
  if (state.questionShownAt === undefined) {
    throw new Error('The question has not been shown yet');
  }
  if (state.pausedAt !== undefined) {
    throw new Error('The timer is paused');
  }
  if (!exercise.options.includes(chosen)) {
    throw new Error(`${chosen} is not one of the options`);
  }
  const record: AnswerRecord = {
    exercise,
    chosen,
    isCorrect: chosen === exercise.answer,
    responseMs: Math.max(0, Math.round(clock() - state.questionShownAt - state.pausedMs)),
    missedShots: state.pendingMisses,
  };
  const answers = [...state.answers, record];
  return {
    ...state,
    answers,
    status: answers.length >= state.exercises.length ? 'complete' : 'inProgress',
    questionShownAt: undefined,
    pausedMs: 0,
    pendingMisses: 0,
  };
}

/**
 * An arrow that hit no target: it is not an answer, the question stays and the timer keeps
 * running, but the miss is counted for the next answer.
 */
export function recordMiss(state: SessionState): SessionState {
  if (isFinished(state) || state.questionShownAt === undefined || state.pausedAt !== undefined) {
    return state;
  }
  return { ...state, pendingMisses: state.pendingMisses + 1 };
}

/** Stops the response timer, for example while the exit confirmation is open. */
export function pauseQuestionTimer(state: SessionState, clock: Clock): SessionState {
  if (isFinished(state) || state.questionShownAt === undefined || state.pausedAt !== undefined) {
    return state;
  }
  return { ...state, pausedAt: clock() };
}

/** Restarts the response timer; the paused time does not count. */
export function resumeQuestionTimer(state: SessionState, clock: Clock): SessionState {
  if (state.pausedAt === undefined) {
    return state;
  }
  return {
    ...state,
    pausedMs: state.pausedMs + Math.max(0, clock() - state.pausedAt),
    pausedAt: undefined,
  };
}

/**
 * Leaves the session before the 10th answer. It becomes incomplete, keeps the answers
 * already given and remembers the question the child was on and why it was left. A finished
 * session is kept as it is.
 */
export function endSessionEarly(state: SessionState, reason: EndReason): SessionState {
  if (isFinished(state)) {
    return state;
  }
  return {
    ...state,
    status: 'incomplete',
    stoppedAtQuestion: currentQuestionNumber(state),
    endReason: reason,
    questionShownAt: undefined,
    pausedMs: 0,
    pausedAt: undefined,
  };
}

function assertInProgress(state: SessionState): void {
  if (isFinished(state)) {
    throw new Error('The session is already finished');
  }
}
