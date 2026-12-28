import {
  BoxGeometry,
  type BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  PlaneGeometry,
  Raycaster,
  Vector3,
} from 'three';
import { ENVIRONMENT_COLORS as C } from './colors';
import type { GroundPoint } from './layout';
import { lowPolyMaterial, merge, piece } from './lowPoly';
import { terrainHeight } from './terrain';

/** To the right, farther than the castle, clear of the targets, the portal and the island. */
const ANGLE_DEG = 56;
const DISTANCE = 96;
export const TOWER_POSITION: GroundPoint = {
  x: Math.sin((ANGLE_DEG * Math.PI) / 180) * DISTANCE,
  z: -Math.cos((ANGLE_DEG * Math.PI) / 180) * DISTANCE,
};
const BODY_HEIGHT = 30;
const BODY_RADIUS = { foot: 3.4, top: 2.6 };
const ROOF_HEIGHT = 11;
/** From the ground at its foot to the tip of its roof. */
export const TOWER_HEIGHT = BODY_HEIGHT + 3 + ROOF_HEIGHT;
const WINDOW = { y: 23, width: 1, height: 1.8 };
/** How far the wall is from the middle at the height of the glowing window. */
const WINDOW_WALL =
  BODY_RADIUS.top + (BODY_RADIUS.foot - BODY_RADIUS.top) * (1 - WINDOW.y / BODY_HEIGHT);
/** How far the stone foundation reaches under the foot, on sloping ground. */
const FOUNDATION = 5;
const at = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z);

export function isNearTower({ x, z }: GroundPoint): boolean {
  return Math.hypot(x - TOWER_POSITION.x, z - TOWER_POSITION.z) < 8;
}

/**
 * A wizard's tower: tall and slender, of stone, with a balcony near the top, a pointed purple
 * roof and one window that glows with a soft warm light. It stands on the foot of the
 * `mountains` there, so it never sinks into them.
 */
export function createTower(mountains: Object3D): Group {
  const tower = new Group();
  tower.name = 'tower';
  const glow = new Mesh(
    new PlaneGeometry(WINDOW.width, WINDOW.height),
    new MeshBasicMaterial({ color: C.towerLight }),
  );
  // Just in front of its stone frame, on the side that faces the player.
  glow.position.set(0, WINDOW.y, WINDOW_WALL + 0.14);
  tower.add(new Mesh(merge(towerParts()), lowPolyMaterial), glow);
  const { x, z } = TOWER_POSITION;
  tower.position.set(x, footHeight(mountains), z);
  tower.rotation.y = Math.atan2(-x, -z);
  return tower;
}

/**
 * Height of the ground (or the mountain over it) under the tower: the lowest around its
 * foot, so it never floats; its foundation goes a few meters down.
 */
function footHeight(mountains: Object3D): number {
  mountains.updateMatrixWorld(true);
  const ray = new Raycaster();
  const down = new Vector3(0, -1, 0);
  const heights = [0, 1, 2, 3, 4].map((k) => {
    const x = TOWER_POSITION.x + (k < 4 ? Math.cos(k * 1.57) * 4 : 0);
    const z = TOWER_POSITION.z + (k < 4 ? Math.sin(k * 1.57) * 4 : 0);
    ray.set(new Vector3(x, 300, z), down);
    const hit = ray.intersectObject(mountains, true)[0];
    return Math.max(terrainHeight(x, z), hit?.point.y ?? -Infinity);
  });
  return Math.min(...heights);
}

function towerParts(): BufferGeometry[] {
  const roofBase = BODY_HEIGHT + 3;
  const windows = [9, 16].map((y, index) =>
    piece(
      new BoxGeometry(0.8, 1.4, 0.3),
      C.window,
      new Matrix4()
        .makeRotationY(index === 0 ? 0.6 : -0.7)
        .multiply(at(0, y, BODY_RADIUS.foot - (y / BODY_HEIGHT) * 0.8)),
    ),
  );
  return [
    piece(
      new CylinderGeometry(5, 5.6, FOUNDATION + 1, 8),
      C.stoneDark,
      at(0, (1 - FOUNDATION) / 2, 0),
    ),
    piece(
      new CylinderGeometry(BODY_RADIUS.top, BODY_RADIUS.foot, BODY_HEIGHT, 8),
      C.stone,
      at(0, BODY_HEIGHT / 2, 0),
    ),
    // The door, two small windows and the frame of the glowing one.
    piece(new BoxGeometry(1.6, 2.8, 0.4), C.gate, at(0, 2.4, BODY_RADIUS.foot - 0.05)),
    ...windows,
    piece(
      new BoxGeometry(WINDOW.width + 0.5, WINDOW.height + 0.5, 0.2),
      C.stoneDark,
      at(0, WINDOW.y, WINDOW_WALL),
    ),
    // A balcony with a low wall, the room on top and the pointed roof with a gold tip.
    piece(new CylinderGeometry(4, 3, 1, 8), C.stoneDark, at(0, BODY_HEIGHT, 0)),
    piece(new CylinderGeometry(4, 4, 0.9, 8, 1, true), C.stone, at(0, BODY_HEIGHT + 0.9, 0)),
    piece(new CylinderGeometry(3, 3, 3, 8), C.stone, at(0, BODY_HEIGHT + 1.5, 0)),
    piece(new ConeGeometry(4.3, ROOF_HEIGHT, 8), C.roofs[1], at(0, roofBase + ROOF_HEIGHT / 2, 0)),
    piece(new IcosahedronGeometry(0.6, 0), C.banner[0], at(0, roofBase + ROOF_HEIGHT + 0.3, 0)),
  ];
}
