import { InstancedMesh, Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createSeededRandom } from '../../core/random';
import { isNearCastle } from './castle';
import { createForest } from './forest';
import { isNearLake } from './lake';
import { valleyWeight } from './layout';
import { ENVIRONMENT_SEED } from './index';
import { createMountains } from './mountains';
import { isNearPath } from './path';

/** The forest of the scenery, with the same random draws before it as the real one. */
function forest() {
  const random = createSeededRandom(ENVIRONMENT_SEED);
  createMountains(random);
  return createForest(random, {
    avoid: isNearCastle,
    clear: (mesh) => mesh,
    autumnAvoid: (point) => isNearCastle(point) || isNearPath(point),
    valley: {
      isIn: (point) => valleyWeight(point) > 0.3,
      avoid: (point) => isNearCastle(point) || isNearPath(point) || isNearLake(point),
    },
  });
}

function crowns(meshes: readonly InstancedMesh[], radii: readonly number[]) {
  const matrix = new Matrix4();
  const position = new Vector3();
  const scale = new Vector3();
  return meshes.flatMap((mesh, kind) =>
    Array.from({ length: mesh.count }, (_, index) => {
      mesh.getMatrixAt(index, matrix);
      position.setFromMatrixPosition(matrix);
      scale.setFromMatrixScale(matrix);
      return { x: position.x, z: position.z, radius: radii[kind] * scale.x };
    }),
  );
}

describe('createForest', () => {
  it('declares a crown radius that covers every kind of tree', () => {
    const { meshes, crownRadii } = forest();
    expect(meshes).toHaveLength(5);
    meshes.forEach((mesh, kind) => {
      const position = mesh.geometry.getAttribute('position');
      let widest = 0;
      for (let i = 0; i < position.count; i++) {
        widest = Math.max(widest, Math.hypot(position.getX(i), position.getZ(i)));
      }
      expect(widest).toBeLessThanOrEqual(crownRadii[kind] + 1e-3);
      expect(widest).toBeGreaterThan(crownRadii[kind] * 0.8);
    });
  });

  it('never lets two crowns overlap, old, autumn and valley trees alike', () => {
    const { meshes, crownRadii } = forest();
    const all = crowns(meshes, crownRadii);
    expect(all.length).toBeGreaterThan(200);
    for (let a = 0; a < all.length; a++) {
      for (let b = a + 1; b < all.length; b++) {
        const gap = Math.hypot(all[a].x - all[b].x, all[a].z - all[b].z);
        expect(gap).toBeGreaterThanOrEqual(all[a].radius + all[b].radius);
      }
    }
  });

  it('puts only the calm valley trees in the valley, all clear of the lake', () => {
    const { meshes, crownRadii } = forest();
    const [old, valley] = [meshes.slice(0, 3), meshes[4]];
    crowns(old, crownRadii).forEach((crown) =>
      expect(valleyWeight(crown)).toBeLessThanOrEqual(0.3),
    );
    const placed = crowns([valley], [crownRadii[4]]);
    expect(placed.length).toBeGreaterThan(20);
    placed.forEach((crown) => expect(isNearLake(crown)).toBe(false));
  });

  it('leaves the autumn trees out when they are hidden', () => {
    const random = createSeededRandom(ENVIRONMENT_SEED);
    const { meshes } = createForest(random, { avoid: () => false, clear: (mesh) => mesh });
    expect(meshes).toHaveLength(3);
  });
});
