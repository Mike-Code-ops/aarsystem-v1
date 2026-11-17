import type { AnswerRecord, Clock, Exercise, ExerciseList, SessionState } from './types';

export const QUESTIONS_PER_SESSION = 10;

export function createSession(list: ExerciseList): SessionState {
  if (list.exercises.length !== QUESTIONS_PER_SESSION) {
    throw new Error(
      `A session needs ${QUESTIONS_PER_SESSION} exercises, list ${list.id} has ${list.exercises.length}`,
    );
  }
  return { listId: list.id, exercises: [...list.exercises], answers: [] };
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

/** Starts the response timer: call it when the current question appears on screen. */
export function markQuestionShown(state: SessionState, clock: Clock): SessionState {
  if (isFinished(state)) {
    throw new Error('The session is already finished');
  }
  return { ...state, questionShownAt: clock() };
}

export function submitAnswer(state: SessionState, chosen: number, clock: Clock): SessionState {
  const exercise = currentExercise(state);
  if (!exercise) {
    throw new Error('The session is already finished');
  }
  if (state.questionShownAt === undefined) {
    throw new Error('The question has not been shown yet');
  }
  if (!exercise.options.includes(chosen)) {
    throw new Error(`${chosen} is not one of the options`);
  }
  const record: AnswerRecord = {
    exercise,
    chosen,
    isCorrect: chosen === exercise.answer,
    responseMs: Math.max(0, Math.round(clock() - state.questionShownAt)),
  };
  return { ...state, answers: [...state.answers, record], questionShownAt: undefined };
}
