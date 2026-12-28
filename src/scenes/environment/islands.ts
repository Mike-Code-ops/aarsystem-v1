import { type BufferGeometry, ConeGeometry, CylinderGeometry, Matrix4, Mesh, Vector3 } from 'three';
import { createSeededRandom } from '../../core/random';
import type { RandomFn } from '../../core/types';
import { ENVIRONMENT_COLORS } from './colors';
import { glowingLowPolyMaterial, merge, piece, roughen } from './lowPoly';
import { pineGeometry, roundTreeGeometry } from './trees';

const ISLAND_GLOW = 0x3c3530;

/** Floating islands, far and high, to the sides and behind (never ahead of the panel). */
export const ISLANDS = [
  { position: new Vector3(62, 24, -30), radius: 7 },
  { position: new Vector3(-58, 30, 48), radius: 9 },
];

/** Their own seed, so the clouds and the path keep their places. */
const FRONT_SEED = 9127;

/**
 * Two more islands at the front corners: high and far, always to the sides of the panels and
 * the targets, never behind them. Each one has a small waterfall.
 */
export const FRONT_ISLANDS = [-1, 1].map((side) => {
  const angle = (side * 42 * Math.PI) / 180;
  return {
    position: new Vector3(Math.sin(angle) * 78, side < 0 ? 44 : 40, -Math.cos(angle) * 78),
    radius: side < 0 ? 7 : 6,
  };
});

export function createFrontIslands(): Mesh {
  const random = createSeededRandom(FRONT_SEED);
  const parts = FRONT_ISLANDS.flatMap(({ position, radius }, index) =>
    island(position, radius, random, ISLANDS.length + index),
  );
  const islands = new Mesh(merge(parts), glowingLowPolyMaterial(ISLAND_GLOW));
  islands.name = 'front-islands';
  return islands;
}

/** Upside-down rocky cones with a grassy top and a couple of trees, all in one mesh. */
export function createIslands(random: RandomFn): Mesh {
  const parts = ISLANDS.flatMap(({ position, radius }, index) =>
    island(position, radius, random, index),
  );
  const islands = new Mesh(merge(parts), glowingLowPolyMaterial(ISLAND_GLOW));
  islands.name = 'islands';
  return islands;
}

function island(
  center: Vector3,
  radius: number,
  random: RandomFn,
  index: number,
): BufferGeometry[] {
  const at = (x: number, y: number, z: number) =>
    new Matrix4().makeTranslation(center.x + x, center.y + y, center.z + z);

  const rock = new ConeGeometry(radius, radius * 1.8, 8, 3).toNonIndexed();
  rock.rotateX(Math.PI);
  roughen(rock, 0.22, 0.35, 10 + index * 4);
  const grass = new CylinderGeometry(radius * 1.02, radius * 0.95, 0.8, 8).toNonIndexed();
  roughen(grass, 0.08, 0.5, 20 + index);

  const trees: BufferGeometry[] = [];
  for (let k = 0; k < 3; k++) {
    const angle = random() * Math.PI * 2;
    const spot = radius * 0.5 * random();
    const tree = (k % 2 === 0 ? pineGeometry() : roundTreeGeometry()).applyMatrix4(
      new Matrix4().makeScale(1.2, 1.2, 1.2),
    );
    trees.push(tree.applyMatrix4(at(Math.cos(angle) * spot, 0.8, Math.sin(angle) * spot)));
  }
  return [
    piece(rock, ENVIRONMENT_COLORS.islandRock, at(0, -radius * 0.9, 0)),
    piece(grass, ENVIRONMENT_COLORS.grass[2], at(0, 0.4, 0)),
    ...trees,
  ];
}
