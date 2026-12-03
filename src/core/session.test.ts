import { describe, expect, it } from 'vitest';
import {
  QUESTIONS_PER_SESSION,
  correctCount,
  createSession,
  currentExercise,
  currentQuestionNumber,
  endSessionEarly,
  isFinished,
  markQuestionShown,
  pauseQuestionTimer,
  recordMiss,
  resumeQuestionTimer,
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

describe('session status', () => {
  it('starts in progress and becomes complete with the tenth answer', () => {
    const session = createSession(testList);
    expect(session.status).toBe('inProgress');
    expect(answerAll(session, Array(9).fill(true)).status).toBe('inProgress');
    const complete = answerAll(session, Array(10).fill(true));
    expect(complete.status).toBe('complete');
    expect(complete.stoppedAtQuestion).toBeUndefined();
  });
});

describe('endSessionEarly', () => {
  it('leaves the session incomplete, keeping its answers and the question it stopped at', () => {
    const afterThree = answerAll(createSession(testList), [true, false, true]);
    const left = endSessionEarly(markQuestionShown(afterThree, clock), 'quit');
    expect(left.status).toBe('incomplete');
    expect(left.stoppedAtQuestion).toBe(4);
    expect(left.answers).toEqual(afterThree.answers);
    expect(isFinished(left)).toBe(true);
    expect(currentExercise(left)).toBeUndefined();
  });

  it('works on the first question, before any answer', () => {
    const left = endSessionEarly(createSession(testList), 'quit');
    expect(left.status).toBe('incomplete');
    expect(left.stoppedAtQuestion).toBe(1);
    expect(left.answers).toHaveLength(0);
  });

  it('accepts no answers or questions afterwards', () => {
    const shown = markQuestionShown(createSession(testList), clock);
    const left = endSessionEarly(shown, 'quit');
    expect(() => submitAnswer(left, exercises[0].answer, clock)).toThrow();
    expect(() => markQuestionShown(left, clock)).toThrow();
  });

  it('keeps a complete session complete and does not touch the previous state', () => {
    const complete = answerAll(createSession(testList), Array(10).fill(true));
    expect(endSessionEarly(complete, 'quit')).toBe(complete);
    const start = createSession(testList);
    endSessionEarly(start, 'quit');
    expect(start.status).toBe('inProgress');
  });

  it('does nothing more when called twice', () => {
    const left = endSessionEarly(createSession(testList), 'quit');
    expect(endSessionEarly(left, 'quit')).toBe(left);
  });

  it('keeps why the session was left early', () => {
    const start = markQuestionShown(createSession(testList), clock);
    expect(endSessionEarly(start, 'quit').endReason).toBe('quit');
    expect(endSessionEarly(start, 'leftVr').endReason).toBe('leftVr');
    expect(endSessionEarly(start, 'modeChange').endReason).toBe('modeChange');
  });

  it('keeps the first reason, and a complete session has none', () => {
    const left = endSessionEarly(createSession(testList), 'modeChange');
    expect(endSessionEarly(left, 'leftVr').endReason).toBe('modeChange');
    const complete = answerAll(createSession(testList), Array(10).fill(true));
    expect(complete.endReason).toBeUndefined();
    expect(endSessionEarly(complete, 'leftVr').endReason).toBeUndefined();
  });
});

describe('pausing the question timer', () => {
  it('leaves the paused time out of the response time', () => {
    const time = fakeClock();
    let session = markQuestionShown(createSession(testList), time);
    time.advance(1000);
    session = pauseQuestionTimer(session, time);
    time.advance(4000); // the exit confirmation is open
    session = resumeQuestionTimer(session, time);
    time.advance(500);
    session = submitAnswer(session, exercises[0].answer, time);
    expect(session.answers[0].responseMs).toBe(1500);
  });

  it('adds up several pauses on the same question', () => {
    const time = fakeClock();
    let session = markQuestionShown(createSession(testList), time);
    for (let pause = 0; pause < 3; pause++) {
      time.advance(100);
      session = pauseQuestionTimer(session, time);
      time.advance(2000);
      session = resumeQuestionTimer(session, time);
    }
    time.advance(100);
    session = submitAnswer(session, exercises[0].answer, time);
    expect(session.answers[0].responseMs).toBe(400);
  });

  it('starts every question with no paused time', () => {
    const time = fakeClock();
    let session = markQuestionShown(createSession(testList), time);
    session = pauseQuestionTimer(session, time);
    time.advance(3000);
    session = resumeQuestionTimer(session, time);
    session = submitAnswer(session, exercises[0].answer, time);
    session = markQuestionShown(session, time);
    time.advance(700);
    session = submitAnswer(session, exercises[1].answer, time);
    expect(session.answers.map((record) => record.responseMs)).toEqual([0, 700]);
  });

  it('rejects an answer while paused', () => {
    const paused = pauseQuestionTimer(markQuestionShown(createSession(testList), clock), clock);
    expect(() => submitAnswer(paused, exercises[0].answer, clock)).toThrow();
  });

  it('ignores a pause before the question is shown, a second pause and a resume without pause', () => {
    const time = fakeClock();
    const start = createSession(testList);
    expect(pauseQuestionTimer(start, time)).toBe(start);
    const shown = markQuestionShown(start, time);
    expect(resumeQuestionTimer(shown, time)).toBe(shown);
    const paused = pauseQuestionTimer(shown, time);
    time.advance(50);
    expect(pauseQuestionTimer(paused, time)).toBe(paused);
  });

  it('forgets an open pause when the session is left early', () => {
    const paused = pauseQuestionTimer(markQuestionShown(createSession(testList), clock), clock);
    const left = endSessionEarly(paused, 'quit');
    expect(left.pausedAt).toBeUndefined();
    expect(left.status).toBe('incomplete');
  });
});

describe('shooting mode', () => {
  it('is simple unless the session is created for immersive VR, and stays fixed', () => {
    expect(createSession(testList).shootingMode).toBe('simple');
    const immersive = createSession(testList, 'immersive');
    expect(immersive.shootingMode).toBe('immersive');
    expect(answerAll(immersive, Array(10).fill(true)).shootingMode).toBe('immersive');
  });
});

describe('missed shots', () => {
  it('counts the arrows that hit no target before the answer, per question', () => {
    const time = fakeClock();
    let session = markQuestionShown(createSession(testList, 'immersive'), time);
    session = recordMiss(recordMiss(session));
    session = submitAnswer(session, exercises[0].answer, time);
    session = markQuestionShown(session, time);
    session = submitAnswer(session, exercises[1].answer, time);
    expect(session.answers.map((record) => record.missedShots)).toEqual([2, 0]);
  });

  it('is not an answer: the question stays and the timer keeps running', () => {
    const time = fakeClock();
    let session = markQuestionShown(createSession(testList, 'immersive'), time);
    time.advance(1000);
    session = recordMiss(session);
    expect(session.answers).toHaveLength(0);
    expect(currentQuestionNumber(session)).toBe(1);
    time.advance(1500);
    session = submitAnswer(session, exercises[0].answer, time);
    expect(session.answers[0].responseMs).toBe(2500);
  });

  it('is always 0 in simple mode, where every shot hits a target', () => {
    const session = answerAll(createSession(testList), Array(10).fill(true));
    expect(session.answers.every((record) => record.missedShots === 0)).toBe(true);
  });

  it('is ignored before the question is ready, while paused or after the end', () => {
    const start = createSession(testList, 'immersive');
    expect(recordMiss(start)).toBe(start);
    const paused = pauseQuestionTimer(markQuestionShown(start, clock), clock);
    expect(recordMiss(paused)).toBe(paused);
    const done = endSessionEarly(markQuestionShown(start, clock), 'quit');
    expect(recordMiss(done)).toBe(done);
  });

  it('keeps the misses of an unanswered question out of the answers when leaving early', () => {
    const missed = recordMiss(markQuestionShown(createSession(testList, 'immersive'), clock));
    expect(endSessionEarly(missed, 'quit').answers).toHaveLength(0);
  });
});
