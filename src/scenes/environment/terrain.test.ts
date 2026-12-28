import { afterEach, describe, expect, it } from 'vitest';
import { FRONT_VIEW, CASTLE_POSITION, LOOKOUT } from './layout';
import { PATH_LINE } from './path';
import {
  CASTLE_PAD_RADIUS,
  TERRACE_STEP,
  TERRAIN_SEGMENTS,
  groundHeight,
  isOnCliff,
  terrace,
  terrainHeight,
  useTerraces,
} from './terrain';

afterEach(() => useTerraces(true));

describe('terrainHeight', () => {
  it('is exactly 0 where the player stands, so the VR height adjustment still works', () => {
    expect(terrainHeight(0, 0)).toBe(0);
  });

  it('is flat under the targets and the panels', () => {
    for (const x of [-2.7, -0.9, 0.9, 2.7]) {
      expect(terrainHeight(x, -5)).toBe(0);
    }
    expect(terrainHeight(0, -LOOKOUT.radius)).toBe(0);
  });

  it('has hills away from the play area', () => {
    const far = [
      [60, 60],
      [-80, 20],
      [40, -120],
      [0, 130],
    ].map(([x, z]) => Math.abs(terrainHeight(x, z)));
    expect(Math.max(...far)).toBeGreaterThan(1);
  });

  it('is always the same for the same point', () => {
    expect(terrainHeight(37.5, -81.2)).toBe(terrainHeight(37.5, -81.2));
  });
});

describe('groundHeight', () => {
  it('matches terrainHeight at the corners of the mesh grid', () => {
    for (const [x, z] of [
      [-170, -170],
      [-58, -70],
      [30, 82],
    ]) {
      const cell = 340 / TERRAIN_SEGMENTS;
      const cx = Math.round((x + 170) / cell) * cell - 170;
      const cz = Math.round((z + 170) / cell) * cell - 170;
      expect(groundHeight(cx, cz)).toBeCloseTo(terrainHeight(cx, cz), 6);
    }
  });

  it('is flat at 0 in the play area', () => {
    expect(groundHeight(0, 0)).toBe(0);
    expect(groundHeight(-2.7, -5)).toBe(0);
  });

  it('changes linearly inside a triangle of the mesh', () => {
    const a = groundHeight(-50.5, -60.5);
    const b = groundHeight(-50.3, -60.5);
    const c = groundHeight(-50.1, -60.5);
    expect(b - a).toBeCloseTo(c - b, 6);
  });
});

describe('terraces', () => {
  it('cuts the ground into flat steps joined by steep walls', () => {
    expect(terrace(0)).toBe(0);
    expect(terrace(TERRACE_STEP * 2 + 0.4)).toBe(TERRACE_STEP * 2);
    expect(terrace(-TERRACE_STEP - 0.4)).toBe(-TERRACE_STEP);
    // Halfway between two steps it is right in the middle of the wall.
    expect(terrace(TERRACE_STEP * 1.5)).toBeCloseTo(TERRACE_STEP * 1.5, 6);
    for (let h = -12; h < 12; h += 0.05) {
      expect(terrace(h + 0.05)).toBeGreaterThanOrEqual(terrace(h) - 1e-9);
    }
  });

  it('leaves most of the ground far away on a terrace, at a multiple of the step', () => {
    let onStep = 0;
    let total = 0;
    for (let x = -150; x <= 150; x += 7) {
      for (let z = -150; z <= 150; z += 7) {
        if (Math.hypot(x, z) < 40) continue;
        total++;
        const h = terrainHeight(x, z);
        const level = Math.round(h / TERRACE_STEP) * TERRACE_STEP;
        if (Math.abs(h - level) < 0.3) onStep++;
      }
    }
    expect(onStep / total).toBeGreaterThan(0.7);
  });

  it('has walls high enough to see, both up and down from the player', () => {
    const heights: number[] = [];
    for (let x = -120; x <= 120; x += 6) {
      for (let z = -120; z <= 120; z += 6) heights.push(terrainHeight(x, z));
    }
    expect(Math.min(...heights)).toBeLessThanOrEqual(-TERRACE_STEP);
    expect(Math.max(...heights)).toBeGreaterThanOrEqual(TERRACE_STEP * 2);
  });

  it('never rises in front of the player, so nothing hides the targets', () => {
    for (let distance = 6; distance <= FRONT_VIEW.distance; distance += 1.5) {
      for (let angle = -FRONT_VIEW.halfAngleDeg; angle <= FRONT_VIEW.halfAngleDeg; angle += 5) {
        const rad = (angle * Math.PI) / 180;
        expect(terrainHeight(Math.sin(rad) * distance, -Math.cos(rad) * distance)).toBeLessThan(
          0.5,
        );
      }
    }
  });

  it('keeps the castle on one flat terrace', () => {
    const center = terrainHeight(CASTLE_POSITION.x, CASTLE_POSITION.z);
    for (let angle = 0; angle < Math.PI * 2; angle += 0.5) {
      for (const r of [5, 12, CASTLE_PAD_RADIUS - 2]) {
        const x = CASTLE_POSITION.x + Math.cos(angle) * r;
        const z = CASTLE_POSITION.z + Math.sin(angle) * r;
        expect(terrainHeight(x, z)).toBeCloseTo(center, 6);
      }
    }
  });

  it('makes the dirt path a smooth ramp, never a wall', () => {
    for (let i = 0; i < PATH_LINE.length - 1; i++) {
      const a = PATH_LINE[i];
      const b = PATH_LINE[i + 1];
      const rise = Math.abs(terrainHeight(b.x, b.z) - terrainHeight(a.x, a.z));
      expect(rise / Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThan(0.45);
      expect(isOnCliff(a)).toBe(false);
    }
  });

  it('can be switched off for the plain rolling ground of before', () => {
    useTerraces(false);
    expect(terrainHeight(0, 0)).toBe(0);
    const h = terrainHeight(60, 60);
    useTerraces(true);
    expect(terrainHeight(60, 60)).not.toBe(h);
  });
});
