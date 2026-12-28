import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { EYE_HEIGHT } from '../viewport';
import { STATUE_SPOTS, statueFigures } from './statues';

// The game, as seen on the plane of the targets (5 m ahead): their centers, the radius of
// their green glow when grown (0.84 m times 1.1) and the question panel.
const TARGET_X = [-2.7, -0.9, 0.9, 2.7];
const TARGET_Y = 1.6;
const PLANE = 5;
const GLOW_RADIUS = 0.84 * 1.1;
const QUESTION = { halfWidth: 1.8, bottom: 2.5, top: 3.5 };

/** Where a point shows on the plane of the targets, seen from the eyes. */
function onTargetPlane(point: Vector3): { x: number; y: number } {
  const scale = PLANE / -point.z;
  return { x: point.x * scale, y: EYE_HEIGHT + (point.y - EYE_HEIGHT) * scale };
}

function statueOutline(): { x: number; y: number }[] {
  const point = new Vector3();
  return statueFigures().flatMap((part) => {
    const position = part.getAttribute('position');
    return Array.from({ length: position.count }, (_, i) =>
      onTargetPlane(point.fromBufferAttribute(position, i)),
    );
  });
}

describe('statues', () => {
  it('stand ahead, across the lake, about as far as the castle or a little farther', () => {
    for (const { x, z } of STATUE_SPOTS) {
      expect(z).toBeLessThan(0);
      expect(Math.hypot(x, z)).toBeGreaterThanOrEqual(91);
      expect(Math.hypot(x, z)).toBeLessThan(115);
    }
  });

  it('never show behind a target or its glow, seen from the eyes', () => {
    let closest = Infinity;
    for (const { x, y } of statueOutline()) {
      for (const tx of TARGET_X) {
        closest = Math.min(closest, Math.hypot(x - tx, y - TARGET_Y) - GLOW_RADIUS);
      }
    }
    expect(closest).toBeGreaterThan(0.02);
  });

  it('rise in the gaps between the targets, beside the question panel', () => {
    for (const { x, y } of statueOutline()) {
      const insideQuestion =
        Math.abs(x) < QUESTION.halfWidth && y > QUESTION.bottom && y < QUESTION.top;
      expect(insideQuestion).toBe(false);
      // Within each side, between a middle target and an outer one.
      expect(Math.abs(x)).toBeGreaterThan(Math.abs(TARGET_X[1]));
      expect(Math.abs(x)).toBeLessThan(Math.abs(TARGET_X[0]));
    }
  });
});
