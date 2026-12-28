import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { EYE_HEIGHT } from '../viewport';
import { LOOKOUT } from './layout';
import { createLookout, isNearLookout } from './lookout';
import { terrainHeight } from './terrain';

// The targets: 5 m ahead, centers 1.6 m high, faces 0.6 m wide that grow to 1.1 times.
const TARGET_X = [-2.7, -0.9, 0.9, 2.7];
const TARGET_DISTANCE = 5;
const FACE_BOTTOM = 1.6 - 0.6 * 1.1;
const toDegrees = (radians: number) => (radians * 180) / Math.PI;

describe('lookout', () => {
  it('shows entirely below the bottom of every target, seen from the eyes', () => {
    const lowestBottom = Math.min(
      ...TARGET_X.map((x) =>
        toDegrees(Math.atan2(FACE_BOTTOM - EYE_HEIGHT, Math.hypot(x, TARGET_DISTANCE))),
      ),
    );
    const lookout = createLookout();
    const position = lookout.geometry.getAttribute('position');
    const point = new Vector3();
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i);
      const elevation = toDegrees(Math.atan2(point.y - EYE_HEIGHT, Math.hypot(point.x, point.z)));
      expect(elevation).toBeLessThan(lowestBottom);
    }
  });

  it('stands behind the targets, on flat ground, with the drop just behind it', () => {
    expect(LOOKOUT.radius).toBeGreaterThan(TARGET_DISTANCE + 2);
    expect(terrainHeight(0, -LOOKOUT.radius)).toBe(0);
    expect(terrainHeight(4, -LOOKOUT.radius + 1)).toBe(0);
    expect(terrainHeight(0, -LOOKOUT.edge - 6)).toBeLessThan(-3);
  });

  it('keeps the meadow props off the railing, and only there', () => {
    expect(isNearLookout({ x: 0, z: -LOOKOUT.radius })).toBe(true);
    expect(isNearLookout({ x: 0, z: -5 })).toBe(false);
    expect(isNearLookout({ x: 0, z: LOOKOUT.radius })).toBe(false);
  });
});
