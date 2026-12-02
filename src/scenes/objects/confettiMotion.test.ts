import { describe, expect, it } from 'vitest';
import { CONFETTI_SECONDS, confettiPosition } from './confettiMotion';

const start = { x: 0, y: 1.6, z: -5 };

describe('confettiPosition', () => {
  it('starts where the target was hit', () => {
    expect(confettiPosition(start, { x: 1, y: 2, z: 0.5 }, 0)).toEqual(start);
  });

  it('flies out in the direction it was thrown and then falls', () => {
    const velocity = { x: 1.5, y: 2, z: 0.3 };
    const early = confettiPosition(start, velocity, 0.2);
    const late = confettiPosition(start, velocity, CONFETTI_SECONDS);
    expect(early.x).toBeGreaterThan(start.x);
    expect(early.y).toBeGreaterThan(start.y);
    expect(late.y).toBeLessThan(early.y);
  });

  it('stays close to the target, so it never covers the next question', () => {
    const end = confettiPosition(start, { x: 2, y: 2.5, z: 1 }, CONFETTI_SECONDS);
    expect(Math.hypot(end.x - start.x, end.z - start.z)).toBeLessThan(2);
  });
});
