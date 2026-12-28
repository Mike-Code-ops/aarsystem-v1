import {
  type BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  OctahedronGeometry,
  BoxGeometry,
} from 'three';
import { ENVIRONMENT_COLORS as C } from './colors';
import type { GroundPoint } from './layout';
import { lowPolyMaterial, merge, noise3, paintFaces, piece, roughen } from './lowPoly';
import { terrainHeight } from './terrain';

/**
 * Ahead, across the lake: seen from the eyes, each statue rises beside the question panel,
 * over the gap between a middle target and an outer one, always above their glow.
 */
const STATUE_ANGLE_DEG = 21.8;
const STATUE_DISTANCE = 100;
/** Each guardian stands on a rock spire whose top is this high, so it shows above the targets. */
const SPIRE_TOP = 17.6;
const SPIRE_RADIUS = { top: 5, foot: 8.5 };
/** The spearman is modelled about 16 m tall and then made bigger. */
const SCALE = 1.15;
/** Height of a statue's top (the tip of its spear) above the ground at the spire's foot. */
export const STATUE_HEIGHT = SPIRE_TOP + 16.6 * SCALE;
const at = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z);

export const STATUE_SPOTS: readonly GroundPoint[] = [-1, 1].map((side) => {
  const angle = (side * STATUE_ANGLE_DEG * Math.PI) / 180;
  return { x: Math.sin(angle) * STATUE_DISTANCE, z: -Math.cos(angle) * STATUE_DISTANCE };
});

/** Trees and props keep away from the spires. */
export function isNearStatue({ x, z }: GroundPoint): boolean {
  return STATUE_SPOTS.some((spot) => Math.hypot(x - spot.x, z - spot.z) < SPIRE_RADIUS.foot + 3);
}

/**
 * Two giant guardians carved in stone, each on a rock spire across the lake, facing the
 * player: a hooded figure in a long cloak holding a tall spear upright on its outer side.
 * Both, with their spires, are one geometry: one draw call.
 */
export function createStatues(): Mesh {
  const spires = STATUE_SPOTS.map(({ x, z }) =>
    spire().applyMatrix4(at(x, terrainHeight(x, z), z).multiply(facing(x, z))),
  );
  const statues = new Mesh(merge([...spires, ...statueFigures()]), lowPolyMaterial);
  statues.name = 'statues';
  return statues;
}

/** The two carved figures in place on top of their spires (without the spires). */
export function statueFigures(): BufferGeometry[] {
  return STATUE_SPOTS.flatMap(({ x, z }, index) => {
    // The left statue holds the spear in its left hand, the right one in its right.
    const side = index === 0 ? -1 : 1;
    const place = at(x, terrainHeight(x, z) + SPIRE_TOP, z)
      .multiply(facing(x, z))
      .multiply(new Matrix4().makeScale(SCALE * side, SCALE, SCALE));
    return spearman().map((part) => part.applyMatrix4(place));
  });
}

/** Turned to face the player. */
function facing(x: number, z: number): Matrix4 {
  return new Matrix4().makeRotationY(Math.atan2(-x, -z));
}

/** A rough rock spire in muted greys, from below the ground up to SPIRE_TOP, grassy on top. */
function spire(): BufferGeometry {
  const height = SPIRE_TOP + 3;
  const rock = new CylinderGeometry(
    SPIRE_RADIUS.top,
    SPIRE_RADIUS.foot,
    height,
    7,
    5,
  ).toNonIndexed();
  roughen(rock, 0.14, 0.12, 8.1);
  rock.translate(0, height / 2 - 3, 0);
  const greys = C.cliff.map((hex) => new Color(hex));
  const top = new Color(C.softGrass);
  paintFaces(rock, (px, py, pz) =>
    py > SPIRE_TOP - 0.4
      ? top
      : greys[Math.abs(Math.floor(py / 2.5 + noise3(px * 0.2, pz * 0.2, 3.3) * 2)) % greys.length],
  );
  return rock;
}

/** One spearman, facing +Z, feet at the origin, the spear on its right (+X) side. */
function spearman(): BufferGeometry[] {
  const [light, dark] = C.statue;
  return [
    // A plinth carved in the top of the spire.
    piece(new BoxGeometry(5, 0.8, 4), dark, at(0, 0.4, 0)),
    // Legs, a long cloak and the chest.
    piece(new CylinderGeometry(0.5, 0.65, 4.5, 6), dark, at(-0.8, 3, 0)),
    piece(new CylinderGeometry(0.5, 0.65, 4.5, 6), dark, at(0.8, 3, 0)),
    piece(new CylinderGeometry(1.5, 2.3, 6.5, 7), light, at(0, 5, -0.2)),
    piece(new BoxGeometry(3.2, 2.4, 1.8), light, at(0, 9.2, 0)),
    // Head under a pointed hood.
    piece(new IcosahedronGeometry(0.9, 0), light, at(0, 11.2, 0.1)),
    piece(new ConeGeometry(1.35, 2.2, 6), dark, at(0, 12, -0.15)),
    // The spear arm bent up to the shaft; the other hand rests on the chest.
    piece(new BoxGeometry(0.75, 2.4, 0.75), light, at(1.9, 9.2, 0.3)),
    piece(new BoxGeometry(2.2, 0.65, 0.65), light, at(-0.4, 8.8, 1)),
    // A tall spear held upright, its butt on the plinth: shaft, a ring and a leaf-shaped head.
    piece(new CylinderGeometry(0.16, 0.2, 14.2, 5), dark, at(2.3, 7.9, 0.4)),
    piece(new CylinderGeometry(0.3, 0.3, 0.4, 6), light, at(2.3, 15, 0.4)),
    piece(new OctahedronGeometry(0.55, 0).scale(1, 2.2, 0.5), light, at(2.3, 16.1, 0.4)),
  ];
}
