import { describe, expect, it } from 'vitest';
import {
  DRAGON_FIRST_PASS_S,
  DRAGON_MIN_ANGLE_DEG,
  DRAGON_PASS_S,
  DRAGON_PERIOD_S,
  angleFromFront,
  dragonPose,
} from './dragonFlight';

const visibleTimes = (): number[] => {
  const times: number[] = [];
  for (let s = 0; s < 600; s += 0.25) {
    if (dragonPose(s).visible) {
      times.push(s);
    }
  }
  return times;
};

describe('dragonPose', () => {
  it('does not show up at the start of a session', () => {
    for (let s = 0; s < DRAGON_FIRST_PASS_S; s += 0.5) {
      expect(dragonPose(s).visible).toBe(false);
    }
  });

  it('passes now and then: each pass is short and there is a long pause between passes', () => {
    expect(dragonPose(DRAGON_FIRST_PASS_S + 1).visible).toBe(true);
    expect(dragonPose(DRAGON_FIRST_PASS_S + DRAGON_PASS_S + 5).visible).toBe(false);
    expect(dragonPose(DRAGON_FIRST_PASS_S + DRAGON_PERIOD_S + 1).visible).toBe(true);
    const share = visibleTimes().length / (600 / 0.25);
    expect(share).toBeLessThan(0.3);
  });

  it('only flies to the sides and behind, never across the front', () => {
    for (const s of visibleTimes()) {
      const { x, z } = dragonPose(s);
      const angle = angleFromFront(x, z);
      expect(angle).toBeGreaterThanOrEqual(DRAGON_MIN_ANGLE_DEG - 0.01);
      expect(angle).toBeLessThanOrEqual(360 - DRAGON_MIN_ANGLE_DEG + 0.01);
    }
  });

  it('stays high and far away', () => {
    for (const s of visibleTimes()) {
      const { x, y, z } = dragonPose(s);
      expect(y).toBeGreaterThan(20);
      expect(Math.hypot(x, z)).toBeGreaterThanOrEqual(89.9);
    }
  });

  it('moves smoothly, without jumps, and faces where it flies', () => {
    const start = DRAGON_FIRST_PASS_S + 2;
    for (let s = start; s < start + 15; s += 0.1) {
      const a = dragonPose(s);
      const b = dragonPose(s + 0.1);
      expect(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)).toBeLessThan(5);
      const heading = Math.atan2(b.x - a.x, b.z - a.z);
      expect(Math.abs(Math.sin(heading - a.heading))).toBeLessThan(0.05);
    }
  });

  it('flies the other way round on the next pass', () => {
    const first = dragonPose(DRAGON_FIRST_PASS_S + 1);
    const second = dragonPose(DRAGON_FIRST_PASS_S + DRAGON_PERIOD_S + 1);
    expect(Math.sign(first.x)).not.toBe(Math.sign(second.x));
  });
});
