import { describe, expect, it } from 'vitest';
import {
  FAR_FIRST_PASS_S,
  FAR_MIN_ANGLE_DEG,
  FAR_PASS_S,
  FAR_PERIOD_S,
  FRONT_FIRST_PASS_S,
  type DragonRoute,
  angleFromFront,
  dragonPose,
  screenAngle,
} from './dragonFlight';

const visibleTimes = (route: DragonRoute, until = 600): number[] => {
  const times: number[] = [];
  for (let s = 0; s < until; s += 0.25) {
    if (dragonPose(s, route).visible) {
      times.push(s);
    }
  }
  return times;
};

/** Start times of each pass: visible now, hidden a moment before. */
const passStarts = (route: DragonRoute, until = 300): number[] => {
  const starts: number[] = [];
  for (let s = 0.05; s < until; s += 0.05) {
    if (dragonPose(s, route).visible && !dragonPose(s - 0.05, route).visible) {
      starts.push(s);
    }
  }
  return starts;
};

describe('dragon on the welcome screen (front route)', () => {
  it('first shows up a few seconds after the screen opens', () => {
    expect(dragonPose(1, 'front').visible).toBe(false);
    expect(passStarts('front')[0]).toBeCloseTo(FRONT_FIRST_PASS_S, 1);
  });

  it('passes every 10 to 15 seconds', () => {
    const starts = passStarts('front');
    expect(starts.length).toBeGreaterThan(15);
    starts.slice(1).forEach((start, index) => {
      const gap = start - starts[index];
      expect(gap).toBeGreaterThanOrEqual(9.9);
      expect(gap).toBeLessThanOrEqual(15.1);
    });
  });

  it('crosses the sky in front, above the title and inside a desktop view', () => {
    for (const s of visibleTimes('front')) {
      const { x, y, z } = dragonPose(s, 'front');
      const angle = angleFromFront(x, z);
      expect(angle <= 70 || angle >= 290).toBe(true);
      // The title's letters reach about 27° up; a desktop view shows up to about 36°.
      expect(screenAngle(y, z)).toBeGreaterThan(31);
      expect(screenAngle(y, z)).toBeLessThan(34);
    }
  });
});

describe('dragon while playing (far route)', () => {
  it('does not show up at the start of the game', () => {
    for (let s = 0; s < FAR_FIRST_PASS_S; s += 0.5) {
      expect(dragonPose(s, 'far').visible).toBe(false);
    }
  });

  it('passes about every 40 seconds', () => {
    const starts = passStarts('far');
    expect(starts[0]).toBeCloseTo(FAR_FIRST_PASS_S, 1);
    starts.slice(1).forEach((start, index) => {
      expect(start - starts[index]).toBeCloseTo(FAR_PERIOD_S, 1);
    });
    expect(dragonPose(FAR_FIRST_PASS_S + FAR_PASS_S + 2, 'far').visible).toBe(false);
  });

  it('only flies to the sides and behind, never across the front', () => {
    for (const s of visibleTimes('far')) {
      const { x, z } = dragonPose(s, 'far');
      const angle = angleFromFront(x, z);
      expect(angle).toBeGreaterThanOrEqual(FAR_MIN_ANGLE_DEG - 0.01);
      expect(angle).toBeLessThanOrEqual(360 - FAR_MIN_ANGLE_DEG + 0.01);
    }
  });

  it('stays high and far away', () => {
    for (const s of visibleTimes('far')) {
      const { x, y, z } = dragonPose(s, 'far');
      expect(y).toBeGreaterThan(20);
      expect(Math.hypot(x, z)).toBeGreaterThanOrEqual(89.9);
    }
  });
});

describe('both routes', () => {
  it('move smoothly and face where they fly', () => {
    for (const route of ['front', 'far'] as const) {
      const start = (route === 'front' ? FRONT_FIRST_PASS_S : FAR_FIRST_PASS_S) + 0.5;
      for (let s = start; s < start + 5; s += 0.1) {
        const a = dragonPose(s, route);
        const b = dragonPose(s + 0.1, route);
        expect(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)).toBeLessThan(5);
        const heading = Math.atan2(b.x - a.x, b.z - a.z);
        expect(Math.abs(Math.sin(heading - a.heading))).toBeLessThan(0.05);
      }
    }
  });

  it('go the other way round on the next pass', () => {
    for (const route of ['front', 'far'] as const) {
      const [first, second] = passStarts(route);
      expect(Math.sign(dragonPose(first + 0.3, route).x)).not.toBe(
        Math.sign(dragonPose(second + 0.3, route).x),
      );
    }
  });
});
