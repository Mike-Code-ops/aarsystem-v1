import { describe, expect, it } from 'vitest';
import {
  SESSION_TIME_LIMIT_MS,
  createPlayTimer,
  isTimeUp,
  pausePlayTimer,
  playedMs,
  remainingMs,
  resumePlayTimer,
  shouldStopForTime,
  startPlayTimer,
  timeLimitFromSeconds,
} from './playTime';
import type { Clock } from './types';

function fakeClock(start = 5000): Clock & { advance(ms: number): void } {
  let now = start;
  return Object.assign(() => now, { advance: (ms: number) => (now += ms) });
}

describe('play timer', () => {
  it('has a 10 minute limit by default', () => {
    expect(SESSION_TIME_LIMIT_MS).toBe(600_000);
    expect(createPlayTimer().limitMs).toBe(SESSION_TIME_LIMIT_MS);
  });

  it('counts nothing before the first question (the tutorial never counts)', () => {
    const clock = fakeClock();
    const timer = createPlayTimer(30_000);
    clock.advance(120_000);
    expect(playedMs(timer, clock)).toBe(0);
    expect(isTimeUp(timer, clock)).toBe(false);
    expect(pausePlayTimer(timer, clock)).toBe(timer);
  });

  it('starts with the first question and later questions do not restart it', () => {
    const clock = fakeClock();
    let timer = startPlayTimer(createPlayTimer(30_000), clock);
    clock.advance(10_000);
    timer = startPlayTimer(timer, clock);
    clock.advance(5_000);
    expect(playedMs(timer, clock)).toBe(15_000);
    expect(remainingMs(timer, clock)).toBe(15_000);
  });

  it('leaves out the paused time, also over several pauses', () => {
    const clock = fakeClock();
    let timer = startPlayTimer(createPlayTimer(30_000), clock);
    clock.advance(10_000);
    timer = pausePlayTimer(timer, clock);
    clock.advance(20_000);
    expect(playedMs(timer, clock)).toBe(10_000);
    expect(isTimeUp(timer, clock)).toBe(false);
    timer = resumePlayTimer(timer, clock);
    clock.advance(5_000);
    timer = pausePlayTimer(pausePlayTimer(timer, clock), clock);
    clock.advance(60_000);
    timer = resumePlayTimer(resumePlayTimer(timer, clock), clock);
    expect(playedMs(timer, clock)).toBe(15_000);
    clock.advance(15_000);
    expect(isTimeUp(timer, clock)).toBe(true);
    expect(remainingMs(timer, clock)).toBe(0);
  });

  it('waits for an answer on its way before stopping', () => {
    const clock = fakeClock();
    const timer = startPlayTimer(createPlayTimer(1_000), clock);
    clock.advance(1_500);
    expect(shouldStopForTime(timer, clock, true)).toBe(false);
    expect(shouldStopForTime(timer, clock, false)).toBe(true);
    expect(shouldStopForTime(startPlayTimer(createPlayTimer(), clock), clock, false)).toBe(false);
  });
});

describe('timeLimitFromSeconds', () => {
  it('reads a positive number of seconds', () => {
    expect(timeLimitFromSeconds('30')).toBe(30_000);
    expect(timeLimitFromSeconds('2.5')).toBe(2_500);
  });

  it('keeps the real limit for anything else', () => {
    for (const raw of [null, undefined, '', ' ', 'abc', '0', '-10', 'Infinity']) {
      expect(timeLimitFromSeconds(raw)).toBe(SESSION_TIME_LIMIT_MS);
    }
  });
});
