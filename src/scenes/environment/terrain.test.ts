import { describe, expect, it } from 'vitest';
import { groundHeight, terrainHeight } from './terrain';

describe('terrainHeight', () => {
  it('is exactly 0 where the player stands, so the VR height adjustment still works', () => {
    expect(terrainHeight(0, 0)).toBe(0);
  });

  it('is flat under the targets and the panels', () => {
    for (const x of [-2.7, -0.9, 0.9, 2.7]) {
      expect(terrainHeight(x, -5)).toBe(0);
    }
    expect(terrainHeight(0, -10)).toBe(0);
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
      const cell = 340 / 85;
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
