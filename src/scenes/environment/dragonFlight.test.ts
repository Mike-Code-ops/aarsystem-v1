import { describe, expect, it } from 'vitest';
import {
  DRAGON_FIRST_PASS_S,
  DRAGON_MIN_ANGLE_DEG,
  DRAGON_PASS_S,
  DRAGON_PERIOD_S,
  angleFromFront,
  dragonPose,
} from './dragonFlight';

const visibleTimes = (until = 900): number[] => {
  const times: number[] = [];
  for (let s = 0; s < until; s += 0.25) {
    if (dragonPose(s).visible) {
      times.push(s);
    }
  }
  return times;
};

const passStarts = (until = 600): number[] => {
  const starts: number[] = [];
  for (let s = 0.05; s < until; s += 0.05) {
    if (dragonPose(s).visible && !dragonPose(s - 0.05).visible) {
      starts.push(s);
    }
  }
  return starts;
};

describe('dragonPose', () => {
  it('does not show up in the first 25 seconds', () => {
    for (let s = 0; s < DRAGON_FIRST_PASS_S; s += 0.5) {
      expect(dragonPose(s).visible).toBe(false);
    }
    expect(passStarts()[0]).toBeCloseTo(DRAGON_FIRST_PASS_S, 1);
  });

  it('passes about every 70 seconds, with long pauses in between', () => {
    const starts = passStarts();
    starts.slice(1).forEach((start, index) => {
      expect(start - starts[index]).toBeCloseTo(DRAGON_PERIOD_S, 1);
    });
    expect(DRAGON_PERIOD_S).toBe(70);
    expect(dragonPose(DRAGON_FIRST_PASS_S + DRAGON_PASS_S + 5).visible).toBe(false);
    expect(visibleTimes().length / (900 / 0.25)).toBeLessThan(0.35);
  });

  it('only flies to the sides and behind, never across the front', () => {
    for (const s of visibleTimes()) {
      const { x, z } = dragonPose(s);
      const angle = angleFromFront(x, z);
      expect(angle).toBeGreaterThanOrEqual(DRAGON_MIN_ANGLE_DEG - 0.01);
      expect(angle).toBeLessThanOrEqual(360 - DRAGON_MIN_ANGLE_DEG + 0.01);
    }
  });

  it('stays high and between 90 and 175 m away', () => {
    for (const s of visibleTimes()) {
      const { x, y, z } = dragonPose(s);
      expect(y).toBeGreaterThan(20);
      expect(y).toBeLessThan(40);
      expect(Math.hypot(x, z)).toBeGreaterThanOrEqual(89.9);
      expect(Math.hypot(x, z)).toBeLessThanOrEqual(175.1);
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
