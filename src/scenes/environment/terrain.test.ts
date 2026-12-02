import { describe, expect, it } from 'vitest';
import { terrainHeight } from './terrain';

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
