import {
  BoxGeometry,
  type BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Matrix4,
  Mesh,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from 'three';
import { ENVIRONMENT_COLORS as C } from './colors';
import type { GroundPoint } from './layout';
import { lowPolyDoubleSided, lowPolyMaterial, merge, piece } from './lowPoly';
import { terrainHeight } from './terrain';

/** Far and to the front left, diagonal, never behind the panel or the targets. */
export const CASTLE_POSITION: GroundPoint = { x: -58, z: -70 };
/** Ground the castle occupies (plus a margin), kept free of trees and props. */
export const CASTLE_RADIUS = 16;

const WALL = 14;
const WALL_HEIGHT = 5;
const TOWER_HEIGHT = 9;
const at = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z);

export function isNearCastle({ x, z }: GroundPoint): boolean {
  return Math.hypot(x - CASTLE_POSITION.x, z - CASTLE_POSITION.z) < CASTLE_RADIUS;
}

/** A storybook castle: walls with battlements, four towers, a keep, a gate and banners. */
export function createCastle(): Group {
  const castle = new Group();
  castle.name = 'castle';
  const stone = new Mesh(merge(stoneParts()), lowPolyMaterial);
  const banners = new Mesh(merge(bannerParts()), lowPolyDoubleSided);
  castle.add(stone, banners);

  const { x, z } = CASTLE_POSITION;
  castle.position.set(x, terrainHeight(x, z) - 0.3, z);
  // Turn the gate towards the player.
  castle.rotation.y = Math.atan2(-x, -z);
  return castle;
}

function stoneParts(): BufferGeometry[] {
  const half = WALL / 2;
  const parts: BufferGeometry[] = [
    piece(new BoxGeometry(WALL + 6, 1, WALL + 6), C.stoneDark, at(0, 0, 0)),
  ];
  // Four walls with battlements along the top.
  for (let side = 0; side < 4; side++) {
    const turn = new Matrix4().makeRotationY((side * Math.PI) / 2);
    parts.push(
      piece(
        new BoxGeometry(WALL, WALL_HEIGHT, 1),
        C.stone,
        turn.clone().multiply(at(0, WALL_HEIGHT / 2, half)),
      ),
    );
    for (let k = -half + 0.8; k <= half - 0.8; k += 1.6) {
      parts.push(
        piece(
          new BoxGeometry(0.8, 0.8, 1.1),
          C.stone,
          turn.clone().multiply(at(k, WALL_HEIGHT + 0.4, half)),
        ),
      );
    }
  }
  // Gate on the wall that faces the player (+Z once the castle is turned).
  parts.push(piece(new BoxGeometry(3, 3.6, 0.3), C.gate, at(0, 1.8, half + 0.55)));
  // Corner towers with colored cone roofs.
  [
    [-half, -half],
    [half, -half],
    [-half, half],
    [half, half],
  ].forEach(([tx, tz], index) => {
    parts.push(
      piece(new CylinderGeometry(1.9, 2.1, TOWER_HEIGHT, 8), C.stone, at(tx, TOWER_HEIGHT / 2, tz)),
    );
    parts.push(
      piece(
        new ConeGeometry(2.5, 3.6, 8),
        C.roofs[index % C.roofs.length],
        at(tx, TOWER_HEIGHT + 1.8, tz),
      ),
    );
  });
  // Central keep, taller, with its own roof.
  parts.push(piece(new CylinderGeometry(2.8, 3, 14, 8), C.stoneDark, at(0, 7, 0)));
  parts.push(piece(new ConeGeometry(3.6, 5, 8), C.roofs[1], at(0, 16.5, 0)));
  // Flag poles on top of every roof.
  roofTops().forEach((top) => {
    parts.push(
      piece(new CylinderGeometry(0.06, 0.06, 2.2, 4), C.trunk, at(top.x, top.y + 1.1, top.z)),
    );
  });
  return parts;
}

function bannerParts(): BufferGeometry[] {
  return roofTops().map((top, index) =>
    piece(
      new PlaneGeometry(1.4, 0.8),
      C.banner[index % C.banner.length],
      new Matrix4().compose(
        new Vector3(top.x + 0.7, top.y + 1.7, top.z),
        new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 0.4),
        new Vector3(1, 1, 1),
      ),
    ),
  );
}

function roofTops(): Vector3[] {
  const half = WALL / 2;
  return [
    new Vector3(-half, TOWER_HEIGHT + 3.6, -half),
    new Vector3(half, TOWER_HEIGHT + 3.6, -half),
    new Vector3(-half, TOWER_HEIGHT + 3.6, half),
    new Vector3(half, TOWER_HEIGHT + 3.6, half),
    new Vector3(0, 19, 0),
  ];
}
