import { describe, expect, it } from 'vitest';
import {
  QUESTIONS_PER_SESSION,
  correctCount,
  createSession,
  currentExercise,
  currentQuestionNumber,
  isFinished,
  markQuestionShown,
  submitAnswer,
} from './session';
import type { Clock, Exercise, ExerciseList, SessionState } from './types';

function exercise(factorA: number, factorB: number): Exercise {
  const answer = factorA * factorB;
  return { factorA, factorB, answer, options: [answer, answer + 1, answer + 2, answer + 3] };
}

function list(exercises: readonly Exercise[]): ExerciseList {
  return { id: '3-4-T', factorSetId: '3-4', variant: 'T', seed: 0, exercises };
}

const exercises = Array.from({ length: QUESTIONS_PER_SESSION }, (_, i) => exercise(3, i + 1));
const testList = list(exercises);

/** A clock that only moves when the test says so. */
function fakeClock(start = 1000): Clock & { advance(ms: number): void } {
  let now = start;
  const clock = () => now;
  return Object.assign(clock, { advance: (ms: number) => (now += ms) });
}

const clock = fakeClock();

function answerAll(state: SessionState, correctPattern: readonly boolean[]): SessionState {
  return correctPattern.reduce((current, correct) => {
    const { answer } = currentExercise(current)!;
    const shown = markQuestionShown(current, clock);
    return submitAnswer(shown, correct ? answer : answer + 1, clock);
  }, state);
}

describe('createSession', () => {
  it('has 10 questions, keeps the list id and starts on the first one', () => {
    const session = createSession(testList);
    expect(QUESTIONS_PER_SESSION).toBe(10);
    expect(session.listId).toBe('3-4-T');
    expect(session.exercises).toEqual(exercises);
    expect(session.answers).toHaveLength(0);
    expect(currentExercise(session)).toBe(exercises[0]);
    expect(currentQuestionNumber(session)).toBe(1);
    expect(isFinished(session)).toBe(false);
  });

  it('rejects a list that is not 10 exercises long', () => {
    expect(() => createSession(list(exercises.slice(0, 9)))).toThrow();
    expect(() => createSession(list([...exercises, exercise(4, 4)]))).toThrow();
  });
});

describe('response time', () => {
  it('measures from the moment the question is shown until the shot', () => {
    const time = fakeClock(5000);
    const shown = markQuestionShown(createSession(testList), time);
    time.advance(2350);
    const answered = submitAnswer(shown, exercises[0].answer, time);
    expect(answered.answers[0].responseMs).toBe(2350);
  });

  it('restarts the timer for every question', () => {
    const time = fakeClock();
    let session = markQuestionShown(createSession(testList), time);
    time.advance(1200);
    session = submitAnswer(session, exercises[0].answer, time);
    time.advance(1500); // feedback time does not count
    session = markQuestionShown(session, time);
    time.advance(800);
    session = submitAnswer(session, exercises[1].answer, time);
    expect(session.answers.map((record) => record.responseMs)).toEqual([1200, 800]);
  });

  it('rounds to whole milliseconds', () => {
    const time = fakeClock(10.2);
    const shown = markQuestionShown(createSession(testList), time);
    time.advance(99.6);
    expect(submitAnswer(shown, exercises[0].answer, time).answers[0].responseMs).toBe(100);
  });

  it('rejects an answer before the question is shown', () => {
    expect(() => submitAnswer(createSession(testList), exercises[0].answer, clock)).toThrow();
  });
});

describe('submitAnswer', () => {
  it('records the chosen option and whether it was correct', () => {
    const start = markQuestionShown(createSession(testList), clock);
    const { answer } = exercises[0];

    expect(submitAnswer(start, answer, clock).answers[0]).toMatchObject({
      exercise: exercises[0],
      chosen: answer,
      isCorrect: true,
    });
    expect(submitAnswer(start, answer + 1, clock).answers[0]).toMatchObject({
      exercise: exercises[0],
      chosen: answer + 1,
      isCorrect: false,
    });
  });

  it('does not modify the previous state', () => {
    const start = markQuestionShown(createSession(testList), clock);
    submitAnswer(start, exercises[0].answer, clock);
    expect(start.answers).toHaveLength(0);
  });

  it('moves to the next question after each answer', () => {
    const afterTwo = answerAll(createSession(testList), [true, false]);
    expect(currentQuestionNumber(afterTwo)).toBe(3);
    expect(currentExercise(afterTwo)).toBe(exercises[2]);
  });

  it('rejects a value that is not one of the options', () => {
    const start = markQuestionShown(createSession(testList), clock);
    expect(() => submitAnswer(start, 999, clock)).toThrow();
  });
});

describe('correctCount', () => {
  it('counts only the correct answers', () => {
    const pattern = [true, false, true, true, false, false, true, true, false, true];
    expect(correctCount(answerAll(createSession(testList), pattern))).toBe(6);
  });

  it('is zero when every answer is wrong and ten when every answer is right', () => {
    expect(correctCount(answerAll(createSession(testList), Array(10).fill(false)))).toBe(0);
    expect(correctCount(answerAll(createSession(testList), Array(10).fill(true)))).toBe(10);
  });
});

describe('end of session', () => {
  it('is not finished after nine answers', () => {
    const almost = answerAll(createSession(testList), Array(9).fill(true));
    expect(isFinished(almost)).toBe(false);
    expect(currentQuestionNumber(almost)).toBe(10);
  });

  it('finishes right after the tenth answer', () => {
    const finished = answerAll(createSession(testList), Array(10).fill(true));
    expect(isFinished(finished)).toBe(true);
    expect(currentExercise(finished)).toBeUndefined();
    expect(finished.answers).toHaveLength(10);
  });

  it('does not accept answers or new questions after finishing', () => {
    const finished = answerAll(createSession(testList), Array(10).fill(true));
    expect(() => submitAnswer(finished, exercises[0].answer, clock)).toThrow();
    expect(() => markQuestionShown(finished, clock)).toThrow();
    expect(finished.answers).toHaveLength(10);
  });
});
