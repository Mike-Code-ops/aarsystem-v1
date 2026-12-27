import { describe, expect, it } from 'vitest';
import { listForSession } from '../core/exerciseLists';
import {
  createSession,
  currentExercise,
  endSessionEarly,
  markQuestionShown,
  submitAnswer,
} from '../core/session';
import type { SessionState } from '../core/types';
import { formatClock, scoreLine, timeLine } from './resultsText';

const clock = () => 0;

function answered(count: number): SessionState {
  let session = createSession(listForSession('3-4', 1));
  for (let i = 0; i < count; i++) {
    session = submitAnswer(
      markQuestionShown(session, clock),
      currentExercise(session)!.answer,
      clock,
    );
  }
  return session;
}

describe('formatClock', () => {
  it('shows minutes and two-digit seconds', () => {
    expect(formatClock(5)).toBe('0:05');
    expect(formatClock(272)).toBe('4:32');
    expect(formatClock(600)).toBe('10:00');
  });

  it('drops the fraction of a second and never goes below zero', () => {
    expect(formatClock(59.9)).toBe('0:59');
    expect(formatClock(-3)).toBe('0:00');
  });
});

describe('scoreLine', () => {
  it('says "N de 10" for a complete session', () => {
    expect(scoreLine(answered(10))).toBe('Aciertos: 10 de 10');
  });

  it('says only "N" when the time ran out', () => {
    expect(scoreLine(endSessionEarly(answered(4), 'timeUp'))).toBe('Aciertos: 4');
  });
});

describe('timeLine', () => {
  it('shows the play time in m:ss', () => {
    expect(timeLine(272_400)).toBe('Tiempo: 4:32');
    expect(timeLine(600_016)).toBe('Tiempo: 10:00');
  });
});
