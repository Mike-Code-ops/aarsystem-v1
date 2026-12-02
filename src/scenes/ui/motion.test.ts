import { describe, expect, it } from 'vitest';
import {
  FADE_IN_SECONDS,
  FADE_OUT_SECONDS,
  POP_SECONDS,
  approach,
  bounce,
  easeOutBack,
  fadeLevel,
  popScale,
} from './motion';

describe('approach', () => {
  it('moves towards the target without passing it', () => {
    const next = approach(1, 1.1, 12, 1 / 60);
    expect(next).toBeGreaterThan(1);
    expect(next).toBeLessThan(1.1);
  });

  it('gives the same result at 72 or 36 frames per second', () => {
    let fast = 1;
    let slow = 1;
    for (let i = 0; i < 72; i++) fast = approach(fast, 2, 8, 1 / 72);
    for (let i = 0; i < 36; i++) slow = approach(slow, 2, 8, 1 / 36);
    expect(fast).toBeCloseTo(slow, 6);
  });

  it('arrives after enough time', () => {
    expect(approach(0, 1, 12, 2)).toBeCloseTo(1, 6);
  });
});

describe('easeOutBack', () => {
  it('starts at 0, ends at 1 and overshoots a little on the way', () => {
    expect(easeOutBack(0)).toBeCloseTo(0);
    expect(easeOutBack(1)).toBe(1);
    const peak = Math.max(...Array.from({ length: 50 }, (_, i) => easeOutBack(i / 50)));
    expect(peak).toBeGreaterThan(1);
    expect(peak).toBeLessThan(1.2);
  });
});

describe('popScale', () => {
  it('waits for its delay, grows and settles at exactly 1', () => {
    expect(popScale(0.1, 0.2)).toBe(0.6);
    expect(popScale(0.3, 0.2)).toBeGreaterThan(0.6);
    expect(popScale(0.2 + POP_SECONDS, 0.2)).toBe(1);
    expect(popScale(10)).toBe(1);
  });
});

describe('bounce', () => {
  it('is 0 at rest, positive during the jump and 0 again at the end', () => {
    expect(bounce(0)).toBe(0);
    expect(bounce(0.15)).toBeGreaterThan(0);
    expect(bounce(0.6)).toBe(0);
    expect(bounce(2)).toBe(0);
  });
});

describe('fadeLevel', () => {
  it('covers the screen while fading out and uncovers it while fading in', () => {
    expect(fadeLevel('out', 0)).toBe(0);
    expect(fadeLevel('out', FADE_OUT_SECONDS / 2)).toBeCloseTo(0.5);
    expect(fadeLevel('out', FADE_OUT_SECONDS)).toBe(1);
    expect(fadeLevel('in', 0)).toBe(1);
    expect(fadeLevel('in', FADE_IN_SECONDS)).toBe(0);
    expect(fadeLevel('in', 5)).toBe(0);
  });

  it('is short: the whole change takes under half a second', () => {
    expect(FADE_OUT_SECONDS + FADE_IN_SECONDS).toBeLessThan(0.5);
  });
});
