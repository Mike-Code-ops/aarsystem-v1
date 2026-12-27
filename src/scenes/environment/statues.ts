import {
  BoxGeometry,
  type BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  TorusGeometry,
} from 'three';
import { ENVIRONMENT_COLORS as C } from './colors';
import type { GroundPoint } from './layout';
import { lowPolyMaterial, merge, piece } from './lowPoly';
import { terrainHeight } from './terrain';

/** Far and to both sides of the front, framing the targets without standing behind them. */
const STATUE_ANGLE_DEG = 63;
const STATUE_DISTANCE = 58;
/** The archer is modelled about 21 m tall and then made bigger, so it reads as a giant. */
const SCALE = 1.6;
/** Height of a statue from the bottom of its pedestal to the tip of its bow. */
export const STATUE_HEIGHT = 21 * SCALE;
const PEDESTAL = 4;
/** The bow is an arc of this radius; its grip is in the archer's hand. */
const BOW_RADIUS = 8;
const BOW_ARC = Math.PI * 0.6;
const BOW_HAND = { x: -4.3, y: PEDESTAL + 10.2, z: 1.4 };
const at = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z);

export const STATUE_SPOTS: readonly GroundPoint[] = [-1, 1].map((side) => {
  const angle = (side * STATUE_ANGLE_DEG * Math.PI) / 180;
  return { x: Math.sin(angle) * STATUE_DISTANCE, z: -Math.cos(angle) * STATUE_DISTANCE };
});

/** Trees and props keep away from the pedestals. */
export function isNearStatue({ x, z }: GroundPoint): boolean {
  return STATUE_SPOTS.some((spot) => Math.hypot(x - spot.x, z - spot.z) < 6 * SCALE);
}

/**
 * Two giant guardian archers carved in stone, standing on pedestals and facing the player:
 * a hooded archer with a long bow upright at its side and a quiver on its back. Both are
 * one geometry, one draw call.
 */
export function createStatues(): Mesh {
  const parts = STATUE_SPOTS.flatMap(({ x, z }) => {
    // The pedestal reaches down to the lowest ground under it, so it never floats.
    const ground = Math.min(
      terrainHeight(x, z),
      terrainHeight(x + 4 * SCALE, z),
      terrainHeight(x - 4 * SCALE, z),
      terrainHeight(x, z + 4 * SCALE),
      terrainHeight(x, z - 4 * SCALE),
    );
    const place = at(x, ground, z)
      .multiply(new Matrix4().makeRotationY(Math.atan2(-x, -z)))
      .multiply(new Matrix4().makeScale(SCALE, SCALE, SCALE));
    return archer().map((part) => part.applyMatrix4(place));
  });
  const statues = new Mesh(merge(parts), lowPolyMaterial);
  statues.name = 'statues';
  return statues;
}

/** One archer, facing +Z, with its feet on top of the pedestal. */
function archer(): BufferGeometry[] {
  const [light, dark] = C.statue;
  const top = PEDESTAL;
  const hood = new ConeGeometry(1.5, 2.4, 6);
  return [
    // Pedestal with a step.
    piece(new BoxGeometry(8, PEDESTAL - 1, 8), dark, at(0, (PEDESTAL - 1) / 2, 0)),
    piece(new BoxGeometry(7, 1, 7), light, at(0, PEDESTAL - 0.5, 0)),
    // Legs, a long cloak and the chest.
    piece(new CylinderGeometry(0.55, 0.7, 5, 6), dark, at(-0.9, top + 2.5, 0)),
    piece(new CylinderGeometry(0.55, 0.7, 5, 6), dark, at(0.9, top + 2.5, 0)),
    piece(new CylinderGeometry(1.7, 2.6, 7, 7), light, at(0, top + 5.5, -0.2)),
    piece(new BoxGeometry(3.6, 2.6, 2), light, at(0, top + 10, 0)),
    // Head under a pointed hood.
    piece(new IcosahedronGeometry(1, 0), light, at(0, top + 12.2, 0.1)),
    piece(hood, dark, at(0, top + 13, -0.15)),
    // The bow arm reaches out to the side; the other hand draws the string.
    piece(new BoxGeometry(2.6, 0.8, 0.8), light, at(-3.05, BOW_HAND.y, 0.6)),
    piece(new BoxGeometry(2.8, 0.7, 0.7), light, at(0.5, top + 9.8, 1.2)),
    // A tall bow upright beside the archer, bulging outwards, and its string.
    piece(
      new TorusGeometry(BOW_RADIUS, 0.3, 4, 10, BOW_ARC),
      dark,
      at(BOW_HAND.x + BOW_RADIUS, BOW_HAND.y, BOW_HAND.z).multiply(
        new Matrix4().makeRotationZ(Math.PI - BOW_ARC / 2),
      ),
    ),
    piece(
      new CylinderGeometry(0.06, 0.06, 2 * BOW_RADIUS * Math.sin(BOW_ARC / 2), 4),
      dark,
      at(BOW_HAND.x + BOW_RADIUS * (1 - Math.cos(BOW_ARC / 2)), BOW_HAND.y, BOW_HAND.z),
    ),
    // A quiver on the back with arrow tips.
    piece(new CylinderGeometry(0.6, 0.5, 4, 6), dark, at(0.7, top + 10, -1.4)),
    piece(new ConeGeometry(0.7, 1, 6), light, at(0.7, top + 12.4, -1.4)),
  ];
}
