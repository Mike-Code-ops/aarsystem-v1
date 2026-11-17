import type { AnswerRecord, Exercise, SessionState } from './types';

export const QUESTIONS_PER_SESSION = 10;

export function createSession(exercises: readonly Exercise[]): SessionState {
  if (exercises.length !== QUESTIONS_PER_SESSION) {
    throw new Error(`A session needs ${QUESTIONS_PER_SESSION} exercises, got ${exercises.length}`);
  }
  return { exercises: [...exercises], answers: [] };
}

export function isFinished(state: SessionState): boolean {
  return state.answers.length >= state.exercises.length;
}

export function currentExercise(state: SessionState): Exercise | undefined {
  return state.exercises[state.answers.length];
}

/** 1-based number of the question on screen. */
export function currentQuestionNumber(state: SessionState): number {
  return Math.min(state.answers.length + 1, state.exercises.length);
}

export function correctCount(state: SessionState): number {
  return state.answers.filter((record) => record.isCorrect).length;
}

export function submitAnswer(state: SessionState, chosen: number): SessionState {
  const exercise = currentExercise(state);
  if (!exercise) {
    throw new Error('The session is already finished');
  }
  if (!exercise.options.includes(chosen)) {
    throw new Error(`${chosen} is not one of the options`);
  }
  const record: AnswerRecord = { exercise, chosen, isCorrect: chosen === exercise.answer };
  return { ...state, answers: [...state.answers, record] };
}
