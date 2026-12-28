import { Mesh, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { CASTLE_POSITION, angleFromFront } from './layout';
import { PORTAL_POSITION } from './stairs';
import { createSeededRandom } from '../../core/random';
import { ENVIRONMENT_SEED } from './index';
import { createMountains } from './mountains';
import { terrainHeight } from './terrain';
import { TOWER_POSITION, createTower } from './tower';

const tower = () => createTower(createMountains(createSeededRandom(ENVIRONMENT_SEED)));

/** Smallest and largest angle from the front of everything in the tower, seen from the player. */
function angularSpan(): [number, number] {
  const built = tower();
  built.updateMatrixWorld(true);
  const point = new Vector3();
  let [low, high] = [180, 0];
  built.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const position = object.geometry.getAttribute('position');
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld);
      const angle = angleFromFront(point);
      [low, high] = [Math.min(low, angle), Math.max(high, angle)];
      expect(point.x).toBeGreaterThan(0);
    }
  });
  return [low, high];
}

describe('wizard tower', () => {
  it('stands to the right, farther away than the castle', () => {
    expect(TOWER_POSITION.x).toBeGreaterThan(0);
    const castle = Math.hypot(CASTLE_POSITION.x, CASTLE_POSITION.z);
    expect(Math.hypot(TOWER_POSITION.x, TOWER_POSITION.z)).toBeGreaterThan(castle);
  });

  it('stands on the ground or on the foot of the mountain, never sunk in it', () => {
    const { x, z } = TOWER_POSITION;
    expect(tower().position.y).toBeGreaterThanOrEqual(terrainHeight(x, z) - 1);
  });

  it('never stands behind a target, nor in front of the stairs and the portal', () => {
    const [low, high] = angularSpan();
    // The targets and their glow reach 35.3 degrees; the stairs and the portal start at 85.
    expect(low).toBeGreaterThan(45);
    expect(high).toBeLessThan(angleFromFront(PORTAL_POSITION) - 10);
  });
});
