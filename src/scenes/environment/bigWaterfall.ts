import { Color, CylinderGeometry, Group, Matrix4, Mesh, TorusGeometry } from 'three';
import { ENVIRONMENT_COLORS as C } from './colors';
import type { GroundPoint } from './layout';
import { lowPolyMaterial, merge, noise3, paintFaces, piece, roughen } from './lowPoly';
import { terrainHeight } from './terrain';
import { createWaterSheet } from './waterfall';

/** Behind and to the right, in front of the mountains: far from the targets. */
const ANGLE_DEG = 160;
const DISTANCE = 112;
export const BIG_WATERFALL_SPOT: GroundPoint = {
  x: Math.sin((ANGLE_DEG * Math.PI) / 180) * DISTANCE,
  z: -Math.cos((ANGLE_DEG * Math.PI) / 180) * DISTANCE,
};
/** The cliff is a rocky butte, wider at the foot than at the top. */
const FOOT_RADIUS = 24;
const TOP_RADIUS = 15;
const SIDES = 8;
// A flat face of the butte looks at the player, this far from its middle.
const FACE = Math.cos(Math.PI / SIDES);
/** Height of the cliff above the ground at its foot. */
export const CLIFF_HEIGHT = 40;
const FALL_WIDTH = 6;
const POOL_RADIUS = 7;
const at = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z);

export function isNearBigWaterfall({ x, z }: GroundPoint): boolean {
  return Math.hypot(x - BIG_WATERFALL_SPOT.x, z - BIG_WATERFALL_SPOT.z) < FOOT_RADIUS + POOL_RADIUS;
}

/**
 * A tall rock cliff at the foot of the mountains with a big waterfall down its face, into a
 * pool ringed with foam. update(seconds) moves the water.
 */
export function createBigWaterfall() {
  const { x, z } = BIG_WATERFALL_SPOT;
  const ground = terrainHeight(x, z);
  const group = new Group();
  group.name = 'big-waterfall';
  group.position.set(x, ground, z);
  // Its face, with the water, looks at the player.
  group.rotation.y = Math.atan2(-x, -z);

  const cliff = new CylinderGeometry(
    TOP_RADIUS,
    FOOT_RADIUS,
    CLIFF_HEIGHT + 8,
    SIDES,
    6,
  ).toNonIndexed();
  cliff.rotateY(Math.PI / SIDES);
  roughen(cliff, 0.12, 0.07, 5.3);
  const rocks = C.cliff.map((hex) => new Color(hex));
  const grass = new Color(C.grass[1]);
  paintFaces(cliff, (px, py, pz) =>
    py > CLIFF_HEIGHT / 2 + 2.5
      ? grass
      : rocks[Math.abs(Math.floor(py / 3 + noise3(px * 0.2, pz * 0.2, 1.7) * 2)) % rocks.length],
  );
  cliff.applyMatrix4(at(0, (CLIFF_HEIGHT + 8) / 2 - 8, 0));
  const pool = [
    piece(
      new CylinderGeometry(POOL_RADIUS + 1.2, POOL_RADIUS + 1.6, 1, 10),
      C.cliff[1],
      at(0, 0.2, FOOT_RADIUS * FACE + POOL_RADIUS - 2),
    ),
    piece(
      new CylinderGeometry(POOL_RADIUS, POOL_RADIUS, 0.3, 10),
      C.moat,
      at(0, 0.6, FOOT_RADIUS * FACE + POOL_RADIUS - 2),
    ),
    piece(
      new TorusGeometry(2.6, 0.6, 4, 10).rotateX(Math.PI / 2),
      C.cloud,
      at(0, 0.8, FOOT_RADIUS * FACE + 1),
    ),
  ];
  const rock = new Mesh(merge([cliff, ...pool]), lowPolyMaterial);

  const water = createWaterSheet(FALL_WIDTH, CLIFF_HEIGHT, [0.88, 1]);
  // Leaning back with the face of the butte, a little in front of it.
  const lean = Math.atan2((FOOT_RADIUS - TOP_RADIUS) * FACE, CLIFF_HEIGHT + 8);
  water.mesh.position.set(0, CLIFF_HEIGHT / 2 + 0.6, ((FOOT_RADIUS + TOP_RADIUS) / 2) * FACE + 2.2);
  water.mesh.rotation.x = -lean;
  group.add(rock, water.mesh);
  return { object: group, update: water.update };
}
