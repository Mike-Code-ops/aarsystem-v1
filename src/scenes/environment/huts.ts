import {
  BoxGeometry,
  type BufferGeometry,
  ConeGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  Object3D,
} from 'three';
import { ENVIRONMENT_COLORS as C } from './colors';
import type { GroundPoint } from './layout';
import { lowPolyMaterial, merge, piece } from './lowPoly';
import { terrainHeight } from './terrain';

/** Where to look for a spot for each hut: angle from the front (degrees), to the sides. */
const HUT_ANGLES = [-100, -128, 96, 122];
const NEAREST = 24;
const FARTHEST = 70;
/** If the preferred angle has no flat ground, these turns around it are tried too. */
const ANGLE_TRIES = [0, 6, -6, 12, -12];
const FOOTPRINT = 3;
const PUFFS = 5;
/** Seconds a puff of smoke takes to rise and fade. */
const PUFF_LIFE = 6;
const at = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z);

/**
 * A spot on flat ground near each preferred angle, as close as possible, away from whatever
 * `avoid` says (the path, the stairs, the statues, the rock walls).
 */
export function hutSpots(avoid: (point: GroundPoint) => boolean): GroundPoint[] {
  return HUT_ANGLES.flatMap((degrees) => {
    for (const turn of ANGLE_TRIES) {
      const angle = ((degrees + turn) * Math.PI) / 180;
      for (let distance = NEAREST; distance <= FARTHEST; distance += 1.5) {
        const spot = { x: Math.sin(angle) * distance, z: -Math.cos(angle) * distance };
        if (isFlat(spot) && !nearby(spot).some(avoid)) {
          return [spot];
        }
      }
    }
    return [];
  });
}

/**
 * Small huts with tiled roofs in purple and blue and a chimney with soft smoke. update(seconds)
 * moves the smoke.
 */
export function createHuts(spots: readonly GroundPoint[]) {
  const group = new Group();
  group.name = 'huts';
  const chimneys = spots.map(({ x, z }, index) => {
    const turn = Math.atan2(-x, -z) + (index % 2 === 0 ? 0.3 : -0.3);
    return { x, z, y: terrainHeight(x, z), turn, roof: C.roofs[index % 2 === 0 ? 1 : 0] };
  });
  const parts = chimneys.flatMap((hut) =>
    hutParts(hut.roof).map((part) =>
      part.applyMatrix4(at(hut.x, hut.y, hut.z).multiply(new Matrix4().makeRotationY(hut.turn))),
    ),
  );
  const smoke = new InstancedMesh(
    new IcosahedronGeometry(0.5, 0),
    new MeshLambertMaterial({
      color: C.cloud,
      transparent: true,
      opacity: 0.55,
      flatShading: true,
    }),
    spots.length * PUFFS,
  );
  smoke.frustumCulled = false;
  group.add(new Mesh(merge(parts), lowPolyMaterial), smoke);

  const tops = chimneys.map(({ x, y, z, turn }) => ({
    x: x + Math.cos(turn) * CHIMNEY.x + Math.sin(turn) * CHIMNEY.z,
    y: y + CHIMNEY.top,
    z: z - Math.sin(turn) * CHIMNEY.x + Math.cos(turn) * CHIMNEY.z,
  }));
  const placer = new Object3D();
  const update = (seconds: number) => {
    tops.forEach((top, hut) => {
      for (let k = 0; k < PUFFS; k++) {
        const age = ((seconds + (k * PUFF_LIFE) / PUFFS + hut * 1.3) % PUFF_LIFE) / PUFF_LIFE;
        placer.position.set(
          top.x + Math.sin(age * 5 + hut) * 0.4 * age,
          top.y + age * 5,
          top.z + age * 1.2,
        );
        // Grows as it rises, then shrinks away instead of popping out.
        placer.scale.setScalar(0.4 + Math.sin(age * Math.PI) * 1.3);
        placer.updateMatrix();
        smoke.setMatrixAt(hut * PUFFS + k, placer.matrix);
      }
    });
    smoke.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { object: group, update };
}

/** Where the chimney is, in the hut's own space: to one side of the roof. */
const CHIMNEY = { x: 1.2, z: -0.6, top: 6.6 };

/** One hut, its door towards +Z: plastered walls, a tiled roof and a stone chimney. */
function hutParts(roof: number): BufferGeometry[] {
  // Rows of tiles: stacked pyramids, each a little smaller and a shade lighter.
  const tiles = [0, 1, 2].map((row) =>
    piece(
      new ConeGeometry(3.6 - row * 1.0, 1.4, 4),
      row % 2 === 0 ? roof : C.roofTile,
      at(0, 3.6 + row * 0.8, 0).multiply(new Matrix4().makeRotationY(Math.PI / 4)),
    ),
  );
  return [
    piece(new BoxGeometry(4.2, 0.4, 4.2), C.stoneDark, at(0, 0.2, 0)),
    piece(new BoxGeometry(3.6, 3, 3.6), C.plaster, at(0, 1.9, 0)),
    piece(new BoxGeometry(1, 1.8, 0.1), C.gate, at(0, 1.3, 1.82)),
    piece(new BoxGeometry(0.8, 0.7, 0.1), C.window, at(1.1, 2.2, 1.82)),
    ...tiles,
    piece(new BoxGeometry(0.7, 2.4, 0.7), C.stone, at(CHIMNEY.x, CHIMNEY.top - 1.2, CHIMNEY.z)),
  ];
}

function isFlat({ x, z }: GroundPoint): boolean {
  const heights = nearby({ x, z }).map((point) => terrainHeight(point.x, point.z));
  return Math.max(...heights) - Math.min(...heights) < 0.3;
}

function nearby({ x, z }: GroundPoint): GroundPoint[] {
  const r = FOOTPRINT;
  return [
    { x, z },
    { x: x + r, z: z + r },
    { x: x - r, z: z + r },
    { x: x + r, z: z - r },
    { x: x - r, z: z - r },
  ];
}
