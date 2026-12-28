import {
  type BufferGeometry,
  Color,
  CylinderGeometry,
  IcosahedronGeometry,
  type InstancedMesh,
  Matrix4,
} from 'three';
import { createSeededRandom } from '../../core/random';
import { ENVIRONMENT_COLORS as C } from './colors';
import { type GroundPoint, angleFromFront, lakeReach, scatter, valleyWeight } from './layout';
import { merge, piece, roughen } from './lowPoly';
import { plant } from './trees';

/** Their own seeds, so the trees of before keep exactly their places. */
const AUTUMN_SEED = 2611;
const VALLEY_SEED = 7043;
const VALLEY_COUNT = 46;
const COUNT = 80;
const SIZE: [number, number] = [0.9, 1.4];
/** How far the wide crown spreads around the trunk at size 1, and at the biggest size. */
export const AUTUMN_CROWN_RADIUS = 2.9;
export const AUTUMN_CROWN_MAX = AUTUMN_CROWN_RADIUS * SIZE[1];
const at = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z);

/** Wide, round-topped tree: a short trunk and a crown of three lumps, about 5 m tall. */
function autumnTreeGeometry(): BufferGeometry {
  const lump = (radius: number, x: number, y: number, z: number, seed: number) => {
    const shape = new IcosahedronGeometry(radius, 0);
    roughen(shape, 0.22, 1.2, seed);
    shape.scale(1, 0.75, 1);
    return piece(shape, 0xffffff, at(x, y, z));
  };
  return merge([
    piece(new CylinderGeometry(0.2, 0.3, 2, 5), C.trunk, at(0, 1, 0)),
    lump(1.9, 0, 3.2, 0, 1.3),
    lump(1.4, 1.3, 2.8, 0.4, 4.1),
    lump(1.3, -1.1, 2.9, -0.6, 7.7),
  ]);
}

/**
 * Autumn trees with wide crowns, yellow and orange (never red), among the trees of before.
 * Mostly to the sides and behind: never in the wedge seen behind the targets.
 */
export function createAutumnTrees(avoid: (point: GroundPoint) => boolean): InstancedMesh {
  const random = createSeededRandom(AUTUMN_SEED);
  const points = scatter({
    count: COUNT,
    random,
    minRadius: 20,
    maxRadius: 110,
    accept: (point) => !avoid(point) && angleFromFront(point) > 55,
    spacing: AUTUMN_CROWN_MAX * 2,
  });
  const mesh = plant(autumnTreeGeometry(), points, random, SIZE);
  mesh.name = 'autumn-trees';
  const leaves = C.autumn.map((hex) => new Color(hex));
  points.forEach((_, index) => mesh.setColorAt(index, leaves[index % leaves.length]));
  return mesh;
}

/**
 * A calm autumn forest down in the valley ahead, around the lake: the same wide trees in
 * muted ochres, so they stay quiet behind the targets.
 */
export function createValleyTrees(avoid: (point: GroundPoint) => boolean): InstancedMesh {
  const random = createSeededRandom(VALLEY_SEED);
  const points = scatter({
    count: VALLEY_COUNT,
    random,
    minRadius: 38,
    maxRadius: 96,
    accept: (point) => !avoid(point) && valleyWeight(point) > 0.6 && lakeReach(point) < 1.8,
    spacing: AUTUMN_CROWN_MAX * 2,
  });
  const mesh = plant(autumnTreeGeometry(), points, random, SIZE);
  mesh.name = 'valley-trees';
  const leaves = C.autumnMuted.map((hex) => new Color(hex));
  points.forEach((_, index) => mesh.setColorAt(index, leaves[index % leaves.length]));
  return mesh;
}
