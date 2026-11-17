import { describe, expect, it } from 'vitest';
import {
  QUESTIONS_PER_SESSION,
  correctCount,
  createSession,
  currentExercise,
  currentQuestionNumber,
  isFinished,
  submitAnswer,
} from './session';
import type { Exercise, SessionState } from './types';

function exercise(factorA: number, factorB: number): Exercise {
  const answer = factorA * factorB;
  return { factorA, factorB, answer, options: [answer, answer + 1, answer + 2, answer + 3] };
}

const exercises = Array.from({ length: QUESTIONS_PER_SESSION }, (_, i) => exercise(2 + (i % 8), 3));

function answerAll(state: SessionState, correctPattern: readonly boolean[]): SessionState {
  return correctPattern.reduce((current, correct) => {
    const { answer } = currentExercise(current)!;
    return submitAnswer(current, correct ? answer : answer + 1);
  }, state);
}

describe('createSession', () => {
  it('has 10 questions and starts on the first one', () => {
    const session = createSession(exercises);
    expect(QUESTIONS_PER_SESSION).toBe(10);
    expect(session.exercises).toHaveLength(10);
    expect(session.answers).toHaveLength(0);
    expect(currentExercise(session)).toBe(exercises[0]);
    expect(currentQuestionNumber(session)).toBe(1);
    expect(isFinished(session)).toBe(false);
  });

  it('rejects a list that is not 10 exercises long', () => {
    expect(() => createSession(exercises.slice(0, 9))).toThrow();
    expect(() => createSession([...exercises, exercise(2, 2)])).toThrow();
  });
});

describe('submitAnswer', () => {
  it('records the chosen option and whether it was correct', () => {
    const start = createSession(exercises);
    const { answer } = exercises[0];

    const afterCorrect = submitAnswer(start, answer);
    expect(afterCorrect.answers[0]).toEqual({
      exercise: exercises[0],
      chosen: answer,
      isCorrect: true,
    });

    const afterWrong = submitAnswer(start, answer + 1);
    expect(afterWrong.answers[0]).toEqual({
      exercise: exercises[0],
      chosen: answer + 1,
      isCorrect: false,
    });
  });

  it('does not modify the previous state', () => {
    const start = createSession(exercises);
    submitAnswer(start, exercises[0].answer);
    expect(start.answers).toHaveLength(0);
  });

  it('moves to the next question after each answer', () => {
    const afterTwo = answerAll(createSession(exercises), [true, false]);
    expect(currentQuestionNumber(afterTwo)).toBe(3);
    expect(currentExercise(afterTwo)).toBe(exercises[2]);
  });

  it('rejects a value that is not one of the options', () => {
    expect(() => submitAnswer(createSession(exercises), 999)).toThrow();
  });
});

describe('correctCount', () => {
  it('counts only the correct answers', () => {
    const pattern = [true, false, true, true, false, false, true, true, false, true];
    const finished = answerAll(createSession(exercises), pattern);
    expect(correctCount(finished)).toBe(6);
  });

  it('is zero when every answer is wrong and ten when every answer is right', () => {
    expect(correctCount(answerAll(createSession(exercises), Array(10).fill(false)))).toBe(0);
    expect(correctCount(answerAll(createSession(exercises), Array(10).fill(true)))).toBe(10);
  });
});

describe('end of session', () => {
  it('is not finished after nine answers', () => {
    const almost = answerAll(createSession(exercises), Array(9).fill(true));
    expect(isFinished(almost)).toBe(false);
    expect(currentQuestionNumber(almost)).toBe(10);
  });

  it('finishes right after the tenth answer', () => {
    const finished = answerAll(createSession(exercises), Array(10).fill(true));
    expect(isFinished(finished)).toBe(true);
    expect(currentExercise(finished)).toBeUndefined();
    expect(finished.answers).toHaveLength(10);
  });

  it('does not accept answers after finishing', () => {
    const finished = answerAll(createSession(exercises), Array(10).fill(true));
    expect(() => submitAnswer(finished, exercises[0].answer)).toThrow();
    expect(finished.answers).toHaveLength(10);
  });
});
