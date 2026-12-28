import { describe, expect, it } from 'vitest';
import { createSeededRandom } from '../../core/random';
import {
  flatness,
  isInFrontView,
  isInPlayArea,
  isKeptClear,
  PLAYER_CLEAR_RADIUS,
  scatter,
} from './layout';

const TARGETS = [-2.7, -0.9, 0.9, 2.7].map((x) => ({ x, z: -5 }));

describe('kept-clear zones', () => {
  it('keeps the player spot and every target inside the play area', () => {
    expect(isInPlayArea({ x: 0, z: 0 })).toBe(true);
    TARGETS.forEach((target) => expect(isInPlayArea(target)).toBe(true));
  });

  it('keeps the view straight ahead clear, but not the sides or the back', () => {
    expect(isInFrontView({ x: 0, z: -30 })).toBe(true);
    expect(isInFrontView({ x: 10, z: -30 })).toBe(true);
    expect(isInFrontView({ x: 30, z: -10 })).toBe(false);
    expect(isInFrontView({ x: 0, z: 30 })).toBe(false);
    expect(isInFrontView({ x: 0, z: -80 })).toBe(false);
  });

  it('does not keep the sides and back clear', () => {
    expect(isKeptClear({ x: 25, z: 0 })).toBe(false);
    expect(isKeptClear({ x: -20, z: 20 })).toBe(false);
  });
});

describe('flatness', () => {
  it('is fully flat where the player stands and under the targets', () => {
    expect(flatness({ x: 0, z: 0 })).toBe(1);
    TARGETS.forEach((target) => expect(flatness(target)).toBe(1));
  });

  it('fades out away from the play area', () => {
    expect(flatness({ x: 15, z: -5 })).toBeGreaterThan(0);
    expect(flatness({ x: 15, z: -5 })).toBeLessThan(1);
    expect(flatness({ x: 60, z: 60 })).toBe(0);
  });
});

describe('scatter', () => {
  const options = (seed: number) => ({
    count: 200,
    random: createSeededRandom(seed),
    minRadius: 8,
    maxRadius: 100,
  });

  it('gives the same points for the same seed', () => {
    expect(scatter(options(7))).toEqual(scatter(options(7)));
  });

  it('gives different points for another seed', () => {
    expect(scatter(options(7))).not.toEqual(scatter(options(8)));
  });

  it('never puts a point in the kept-clear zone, near the player or on the targets', () => {
    for (const point of scatter(options(3))) {
      expect(isKeptClear(point)).toBe(false);
      expect(Math.hypot(point.x, point.z)).toBeGreaterThan(PLAYER_CLEAR_RADIUS);
      TARGETS.forEach((target) =>
        expect(Math.hypot(point.x - target.x, point.z - target.z)).toBeGreaterThan(3),
      );
    }
  });

  it('keeps every two points at least `spacing` apart', () => {
    const points = scatter({ ...options(5), count: 80, spacing: 8 });
    expect(points).toHaveLength(80);
    points.forEach((a, i) =>
      points
        .slice(i + 1)
        .forEach((b) => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(8)),
    );
  });

  it('stays inside the ring and returns the requested amount', () => {
    const points = scatter(options(11));
    expect(points).toHaveLength(200);
    for (const { x, z } of points) {
      const radius = Math.hypot(x, z);
      expect(radius).toBeGreaterThanOrEqual(8 - 1e-9);
      expect(radius).toBeLessThanOrEqual(100 + 1e-9);
    }
  });

  it('honours an extra rule', () => {
    const points = scatter({ ...options(5), accept: ({ x }) => x > 0 });
    points.forEach((point) => expect(point.x).toBeGreaterThan(0));
  });
});
