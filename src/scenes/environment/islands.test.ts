import { Mesh, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { EYE_HEIGHT } from '../viewport';
import { FRONT_ISLANDS, createFrontIslands } from './islands';
import { waterfallPlacement } from './waterfall';

// On the plane of the targets (5 m ahead): everything of the game is inside this box, from
// the targets up to the top of "Pausa" (1.6 m wide, at x = 3 and 3.85 m high).
const PLANE = 5;
const GAME = { halfWidth: 3.8, top: 4.15 };

function pointsOf(mesh: Mesh): Vector3[] {
  mesh.updateMatrixWorld(true);
  const position = mesh.geometry.getAttribute('position');
  return Array.from({ length: position.count }, (_, i) =>
    new Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld),
  );
}

describe('front islands', () => {
  it('are one or two, high and far, at the front corners', () => {
    expect(FRONT_ISLANDS.length).toBeGreaterThanOrEqual(1);
    expect(FRONT_ISLANDS.length).toBeLessThanOrEqual(2);
    for (const { position } of FRONT_ISLANDS) {
      expect(position.z).toBeLessThan(0);
      expect(Math.hypot(position.x, position.z)).toBeGreaterThan(60);
      expect(position.y).toBeGreaterThan(30);
    }
  });

  it('with their waterfalls, never show behind the panels or the targets', () => {
    const fallCorners = FRONT_ISLANDS.flatMap(({ position, radius }) => {
      const { x, y, z, turn, width, height } = waterfallPlacement(position, radius);
      return [-1, 1].flatMap((across) =>
        [-1, 1].map(
          (up) =>
            new Vector3(
              x + Math.cos(turn) * across * (width / 2),
              y + up * (height / 2),
              z - Math.sin(turn) * across * (width / 2),
            ),
        ),
      );
    });
    const points = [...pointsOf(createFrontIslands()), ...fallCorners];
    for (const point of points) {
      expect(point.z).toBeLessThan(0);
      const scale = PLANE / -point.z;
      const x = point.x * scale;
      const y = EYE_HEIGHT + (point.y - EYE_HEIGHT) * scale;
      expect(Math.abs(x) > GAME.halfWidth || y > GAME.top).toBe(true);
    }
  });
});
