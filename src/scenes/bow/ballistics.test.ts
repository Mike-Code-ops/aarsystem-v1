import { describe, expect, it } from 'vitest';
import { launchSpeed } from './bowMechanics';
import {
  type Disc,
  GUIDE_SHARE,
  flightPath,
  guidePoints,
  landingPoint,
  positionAt,
  simulateFlight,
} from './ballistics';

// Bow held at eye height in VR, the four targets 5 m ahead (as in the game).
const BOW = { x: 0, y: 1.45, z: -0.3 };
const TARGETS: Disc[] = [-2.7, -0.9, 0.9, 2.7].map((x) => ({
  center: { x, y: 1.6, z: -5 },
  radius: 0.6,
  assist: 0.25,
}));
const forward = (speed: number, up = 0) => {
  const length = Math.hypot(1, up);
  return { x: 0, y: (speed * up) / length, z: -speed / length };
};
const toward = (x: number, speed: number, up: number) => {
  const dz = -4.7;
  const length = Math.hypot(x, up * 4.7, dz);
  return { x: (speed * x) / length, y: (speed * up * 4.7) / length, z: (speed * dz) / length };
};

describe('positionAt', () => {
  it('falls under gravity', () => {
    const start = { x: 0, y: 2, z: 0 };
    expect(positionAt(start, { x: 0, y: 0, z: -10 }, 0)).toEqual(start);
    const later = positionAt(start, { x: 0, y: 0, z: -10 }, 0.5);
    expect(later.z).toBeCloseTo(-5);
    expect(later.y).toBeLessThan(2);
  });
});

describe('simulateFlight', () => {
  it('reaches the targets comfortably at full draw, with a light curve', () => {
    const end = simulateFlight(BOW, toward(0.9, launchSpeed(1), 0.05), TARGETS);
    expect(end.kind).toBe('disc');
    if (end.kind === 'disc') {
      expect(end.index).toBe(2);
      // The drop over 5 m is visible but small.
      expect(end.time).toBeLessThan(0.4);
    }
  });

  it('falls short with a weak shot aimed straight', () => {
    const end = simulateFlight(BOW, forward(launchSpeed(0.25)), TARGETS);
    expect(end.kind).toBe('ground');
    expect(end.point.y).toBeCloseTo(0, 5);
  });

  it('counts a near miss as a hit on the closest target (assisted aim)', () => {
    // Aimed just past the edge of the second target, inside the margin.
    const direction = toward(-0.9 + 0.75, launchSpeed(1), 0.08);
    const end = simulateFlight(BOW, direction, TARGETS);
    expect(end.kind).toBe('disc');
    if (end.kind === 'disc') {
      expect(end.index).toBe(1);
    }
  });

  it('misses when the arrow passes between targets beyond the margin', () => {
    const between = TARGETS.map((disc) => ({ ...disc, assist: 0.1 }));
    const end = simulateFlight(BOW, toward(0, launchSpeed(1), 0.06), between);
    expect(end.kind).toBe('ground');
  });

  it('flies over everything when aimed high, and still lands on the ground', () => {
    const end = simulateFlight(BOW, forward(launchSpeed(1), 1), TARGETS);
    expect(end.kind).toBe('ground');
  });

  it('falls on to lower ground past the edge, and lands at 0 before it', () => {
    const valley = (_x: number, z: number) => (z < -10 ? -4 : 0);
    const far = simulateFlight(BOW, forward(launchSpeed(1), 0.6), TARGETS, valley);
    expect(far.point.z).toBeLessThan(-10);
    expect(far.point.y).toBeCloseTo(-4, 1);
    const near = simulateFlight(BOW, forward(launchSpeed(0.25), -0.3), TARGETS, valley);
    expect(near.point.z).toBeGreaterThan(-10);
    expect(near.point.y).toBeCloseTo(0, 1);
  });

  it('never lands above 0, even where the ground rises', () => {
    const end = simulateFlight(BOW, forward(launchSpeed(0.5)), TARGETS, () => 3);
    expect(end.point.y).toBeCloseTo(0, 1);
  });
});

describe('landingPoint and flightPath', () => {
  it('keeps the arrow on the target face even after an assisted hit', () => {
    const end = { kind: 'disc' as const, index: 1, point: { x: -0.1, y: 1.6, z: -5 }, time: 0.3 };
    const landing = landingPoint(end, TARGETS);
    expect(Math.hypot(landing.x + 0.9, landing.y - 1.6)).toBeLessThanOrEqual(0.6);
  });

  it('starts at the bow and ends exactly at the landing point', () => {
    const velocity = toward(0.9, launchSpeed(1), 0.05);
    const end = simulateFlight(BOW, velocity, TARGETS);
    const landing = landingPoint(end, TARGETS);
    const path = flightPath(BOW, velocity, end, landing);
    expect(path(0)).toEqual(BOW);
    expect(path(1).x).toBeCloseTo(landing.x);
    expect(path(1).y).toBeCloseTo(landing.y);
    expect(path(1).z).toBeCloseTo(landing.z);
  });
});

describe('guidePoints', () => {
  it('draws the curve, not a straight line, and stops before the target', () => {
    const velocity = forward(launchSpeed(0.6), 0.2);
    const end = simulateFlight(BOW, velocity, TARGETS);
    const points = guidePoints(BOW, velocity, end, 20);
    expect(points[0]).toEqual(BOW);
    const last = points.at(-1)!;
    expect(last.z).toBeGreaterThan(end.point.z);
    const middle = points[10];
    const straightY = BOW.y + (last.y - BOW.y) * (10 / 19);
    expect(Math.abs(middle.y - straightY)).toBeGreaterThan(0.01);
    expect(GUIDE_SHARE).toBeLessThan(1);
  });
});
