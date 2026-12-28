import { Mesh, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { LAKE, LOOKOUT, TARGETS_BOTTOM_DEG, sightElevation } from './layout';
import { createLake, isNearLake } from './lake';
import { TERRACE_STEP, WATER_LEVEL, terrainHeight } from './terrain';

describe('lake', () => {
  it('lies in a valley one terrace below the lookout', () => {
    for (const x of [-15, 0, 15]) {
      expect(terrainHeight(x, -36)).toBeCloseTo(-TERRACE_STEP, 1);
    }
    expect(terrainHeight(0, -LOOKOUT.radius)).toBe(0);
  });

  it('holds its water: the bottom is under it and the shore above it', () => {
    expect(terrainHeight(LAKE.x, LAKE.z)).toBeLessThan(WATER_LEVEL - 0.3);
    for (let angle = 0; angle < Math.PI * 2; angle += 0.4) {
      const x = LAKE.x + Math.cos(angle) * LAKE.radiusX * 1.12;
      const z = LAKE.z + Math.sin(angle) * LAKE.radiusZ * 1.12;
      expect(terrainHeight(x, z)).toBeGreaterThan(WATER_LEVEL);
    }
  });

  it('keeps trees and props off the water', () => {
    expect(isNearLake({ x: LAKE.x, z: LAKE.z })).toBe(true);
    expect(isNearLake({ x: 0, z: -20 })).toBe(false);
  });

  it('softens the slope with rocks and bushes that never show behind the targets', () => {
    const lake = createLake();
    const slope = lake.object.children.find(
      (child): child is Mesh => child instanceof Mesh && child.name !== 'lake-water',
    );
    expect(slope).toBeDefined();
    const position = slope!.geometry.getAttribute('position');
    expect(position.count).toBeGreaterThan(1000);
    const point = new Vector3();
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i);
      expect(sightElevation(Math.hypot(point.x, point.z), point.y)).toBeLessThan(
        TARGETS_BOTTOM_DEG,
      );
    }
  });
});
