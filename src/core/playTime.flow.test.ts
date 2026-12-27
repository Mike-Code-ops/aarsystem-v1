import { describe, expect, it } from 'vitest';
import { listForSession } from './exerciseLists';
import {
  createPlayTimer,
  pausePlayTimer,
  resumePlayTimer,
  shouldStopForTime,
  startPlayTimer,
  type PlayTimer,
} from './playTime';
import {
  createSession,
  currentExercise,
  endSessionEarly,
  isFinished,
  markQuestionShown,
  pauseQuestionTimer,
  resumeQuestionTimer,
  submitAnswer,
} from './session';
import type { Clock, SessionState } from './types';

function fakeClock(start = 0): Clock & { advance(ms: number): void } {
  let now = start;
  return Object.assign(() => now, { advance: (ms: number) => (now += ms) });
}

/** A session played the way the game plays it, with a short time limit. */
function game(limitMs: number) {
  const clock = fakeClock();
  let session: SessionState = createSession(listForSession('2-5-10', 1));
  let timer: PlayTimer = createPlayTimer(limitMs);
  const show = () => {
    session = markQuestionShown(session, clock);
    timer = startPlayTimer(timer, clock);
  };
  return {
    clock,
    get session() {
      return session;
    },
    show,
    answer: () => {
      session = submitAnswer(session, currentExercise(session)!.answer, clock);
    },
    pause: () => {
      session = pauseQuestionTimer(session, clock);
      timer = pausePlayTimer(timer, clock);
    },
    resume: () => {
      session = resumeQuestionTimer(session, clock);
      timer = resumePlayTimer(timer, clock);
    },
    stopsNow: (answerInProgress = false) => shouldStopForTime(timer, clock, answerInProgress),
    stopForTime: () => {
      session = endSessionEarly(session, 'timeUp');
    },
  };
}

describe('a session with a time limit, from start to results', () => {
  it('stops on the question on screen, which stays unanswered', () => {
    const g = game(30_000);
    for (let i = 0; i < 3; i++) {
      g.show();
      g.clock.advance(4_000);
      g.answer();
      g.clock.advance(2_000); // arrow and feedback
    }
    g.show();
    g.clock.advance(11_000);
    expect(g.stopsNow()).toBe(false);
    g.clock.advance(1_000);
    expect(g.stopsNow()).toBe(true);
    g.stopForTime();
    expect(g.session.status).toBe('incomplete');
    expect(g.session.endReason).toBe('timeUp');
    expect(g.session.stoppedAtQuestion).toBe(4);
    expect(g.session.answers).toHaveLength(3);
  });

  it('does not count a pause: pausing 20 s with a 30 s limit does not bring the end closer', () => {
    const g = game(30_000);
    g.show();
    g.clock.advance(10_000);
    g.pause();
    g.clock.advance(20_000);
    expect(g.stopsNow()).toBe(false);
    g.resume();
    g.clock.advance(19_000);
    expect(g.stopsNow()).toBe(false);
    g.clock.advance(1_000);
    expect(g.stopsNow()).toBe(true);
  });

  it('lets an arrow in flight count, then stops', () => {
    const g = game(10_000);
    g.show();
    g.clock.advance(9_900);
    g.answer(); // the shot hits: the answer counts at the moment of the shot
    g.clock.advance(500); // the limit passes while the arrow flies
    expect(g.stopsNow(true)).toBe(false);
    expect(g.stopsNow(false)).toBe(true);
    g.stopForTime();
    expect(g.session.answers).toHaveLength(1);
    expect(g.session.stoppedAtQuestion).toBe(2);
    expect(g.session.endReason).toBe('timeUp');
  });

  it('ends complete, as before, when the 10 answers come before the limit', () => {
    const g = game(60_000);
    for (let i = 0; i < 10; i++) {
      g.show();
      g.clock.advance(3_000);
      g.answer();
    }
    expect(isFinished(g.session)).toBe(true);
    expect(g.session.status).toBe('complete');
    g.clock.advance(60_000);
    g.stopForTime();
    expect(g.session.status).toBe('complete');
    expect(g.session.endReason).toBeUndefined();
  });
});
