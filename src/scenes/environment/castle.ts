import {
  BoxGeometry,
  type BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  TorusGeometry,
  Vector3,
} from 'three';
import { ENVIRONMENT_COLORS as C } from './colors';
import { CASTLE_POSITION, type GroundPoint } from './layout';
import { lowPolyDoubleSided, lowPolyMaterial, merge, piece } from './lowPoly';
import { terrainHeight } from './terrain';

/** Ground the castle and its moat occupy (plus a margin), kept free of trees and props. */
export const CASTLE_RADIUS = 22;

const WALL = 18;
const HALF = WALL / 2;
const WALL_HEIGHT = 7;
const WALL_THICK = 1.4;
const TOWER_HEIGHT = 13;
const GATE_WIDTH = 4;
const GATE_HEIGHT = 5;
const MOAT = 5;
const KEEP_TOP = 24;
const at = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z);
const turnY = (angle: number) => new Matrix4().makeRotationY(angle);

export function isNearCastle({ x, z }: GroundPoint): boolean {
  return Math.hypot(x - CASTLE_POSITION.x, z - CASTLE_POSITION.z) < CASTLE_RADIUS;
}

/**
 * A big storybook castle: walls with battlements, four round towers, a gatehouse and a tall
 * keep. The drawbridge is down over the moat, held by two chains, and a warm light glows
 * inside the gate. Banners are blue and gold, never red.
 */
export function createCastle(): Group {
  const castle = new Group();
  castle.name = 'castle';
  const stone = new Mesh(merge([...stoneParts(), ...bridgeParts()]), lowPolyMaterial);
  const banners = new Mesh(merge(bannerParts()), lowPolyDoubleSided);
  const light = new Mesh(
    new PlaneGeometry(GATE_WIDTH - 0.2, GATE_HEIGHT - 0.2),
    new MeshBasicMaterial({ color: C.gateLight, toneMapped: false }),
  );
  light.position.set(0, GATE_HEIGHT / 2, HALF - WALL_THICK * 0.4);
  castle.add(stone, banners, light);

  const { x, z } = CASTLE_POSITION;
  castle.position.set(x, terrainHeight(x, z) - 0.3, z);
  // Turn the gate towards the player.
  castle.rotation.y = Math.atan2(-x, -z);
  return castle;
}

function stoneParts(): BufferGeometry[] {
  const parts: BufferGeometry[] = [
    piece(new BoxGeometry(WALL + 6, 1, WALL + 6), C.stoneDark, at(0, 0, 0)),
    // The moat in front of the gate, with a stone rim.
    piece(new BoxGeometry(WALL + 6, 0.4, MOAT + 1), C.stoneDark, at(0, 0.2, HALF + 3 + MOAT / 2)),
    piece(new BoxGeometry(WALL + 5, 0.2, MOAT), C.moat, at(0, 0.42, HALF + 3 + MOAT / 2)),
  ];
  for (let side = 0; side < 4; side++) {
    const turn = turnY((side * Math.PI) / 2);
    // The front wall (side 0, towards +Z) leaves a gap for the gate.
    const segments: [number, number][] =
      side === 0
        ? [
            [-HALF, -GATE_WIDTH / 2],
            [GATE_WIDTH / 2, HALF],
          ]
        : [[-HALF, HALF]];
    segments.forEach(([from, to]) => {
      const length = to - from;
      parts.push(
        piece(
          new BoxGeometry(length, WALL_HEIGHT, WALL_THICK),
          C.stone,
          turn.clone().multiply(at((from + to) / 2, WALL_HEIGHT / 2, HALF)),
        ),
      );
      for (let k = from + 0.7; k <= to - 0.7; k += 1.6) {
        parts.push(
          piece(
            new BoxGeometry(0.8, 0.9, WALL_THICK + 0.1),
            C.stone,
            turn.clone().multiply(at(k, WALL_HEIGHT + 0.45, HALF)),
          ),
        );
      }
    });
  }
  // Lintel over the gate and the gatehouse towers on both sides.
  parts.push(
    piece(
      new BoxGeometry(GATE_WIDTH, WALL_HEIGHT - GATE_HEIGHT, WALL_THICK),
      C.stone,
      at(0, GATE_HEIGHT + (WALL_HEIGHT - GATE_HEIGHT) / 2, HALF),
    ),
  );
  [-1, 1].forEach((side) => {
    const tx = side * (GATE_WIDTH / 2 + 1.6);
    parts.push(piece(new BoxGeometry(3.2, 10, 3.2), C.stone, at(tx, 5, HALF + 0.4)));
    parts.push(
      piece(
        new ConeGeometry(2.6, 3.2, 4),
        C.roofs[0],
        at(tx, 11.6, HALF + 0.4).multiply(turnY(Math.PI / 4)),
      ),
    );
  });
  // Round corner towers with colored cone roofs.
  corners().forEach(([tx, tz], index) => {
    parts.push(
      piece(new CylinderGeometry(2.6, 2.9, TOWER_HEIGHT, 8), C.stone, at(tx, TOWER_HEIGHT / 2, tz)),
    );
    for (let k = 0; k < 8; k++) {
      const angle = (k / 8) * Math.PI * 2;
      parts.push(
        piece(
          new BoxGeometry(0.7, 0.8, 0.7),
          C.stone,
          at(tx + Math.cos(angle) * 2.6, TOWER_HEIGHT + 0.4, tz + Math.sin(angle) * 2.6),
        ),
      );
    }
    parts.push(
      piece(
        new ConeGeometry(3.3, 5, 8),
        C.roofs[index % C.roofs.length],
        at(tx, TOWER_HEIGHT + 3.3, tz),
      ),
    );
  });
  // The keep: a square hall with a tall round tower on top.
  parts.push(piece(new BoxGeometry(8, 15, 8), C.stoneDark, at(0, 7.5, -1)));
  parts.push(piece(new CylinderGeometry(2.8, 3, 7, 8), C.stone, at(0, 18.5, -1)));
  parts.push(piece(new ConeGeometry(3.6, 5, 8), C.roofs[1], at(0, KEEP_TOP - 1.5, -1)));
  // Flag poles on every roof.
  roofTops().forEach((top) => {
    parts.push(
      piece(new CylinderGeometry(0.07, 0.07, 2.4, 4), C.trunk, at(top.x, top.y + 1.2, top.z)),
    );
  });
  return parts;
}

/** The drawbridge, down over the moat, and the two chains that hold it. */
function bridgeParts(): BufferGeometry[] {
  const length = MOAT + 3.2;
  const parts: BufferGeometry[] = [];
  for (let k = 0; k < 8; k++) {
    const z = HALF + 0.4 + (k + 0.5) * (length / 8);
    parts.push(
      piece(
        new BoxGeometry(GATE_WIDTH - 0.4, 0.3, length / 8 - 0.05),
        k % 2 === 0 ? C.gate : C.trunk,
        at(0, 0.75, z),
      ),
    );
  }
  [-1, 1].forEach((side) => {
    const from = new Vector3(side * (GATE_WIDTH / 2 - 0.3), GATE_HEIGHT + 0.5, HALF + 0.8);
    const to = new Vector3(side * (GATE_WIDTH / 2 - 0.3), 0.9, HALF + 0.4 + length - 0.3);
    const links = 14;
    const along = to.clone().sub(from);
    const tilt = new Quaternion().setFromUnitVectors(
      new Vector3(0, 1, 0),
      along.clone().normalize(),
    );
    for (let k = 0; k < links; k++) {
      const point = from.clone().addScaledVector(along, (k + 0.5) / links);
      // Every other link turned a quarter, like a real chain.
      const spin = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), (k % 2) * (Math.PI / 2));
      const link = new TorusGeometry(0.2, 0.06, 4, 6);
      link.rotateY(Math.PI / 2);
      link.scale(1, 1.6, 1);
      parts.push(
        piece(
          link,
          C.chain,
          new Matrix4().compose(point, tilt.clone().multiply(spin), new Vector3(1, 1, 1)),
        ),
      );
    }
  });
  return parts;
}

function bannerParts(): BufferGeometry[] {
  // Long banners on the front wall, beside the gate, and small flags on the roofs.
  const wallBanners = [-1, 1].map((side, index) =>
    piece(
      new PlaneGeometry(1.6, 4.2),
      C.banner[index % C.banner.length],
      at(side * (GATE_WIDTH / 2 + 4.6), WALL_HEIGHT - 2.6, HALF + WALL_THICK / 2 + 0.05),
    ),
  );
  const flags = roofTops().map((top, index) =>
    piece(
      new PlaneGeometry(1.6, 0.9),
      C.banner[index % C.banner.length],
      new Matrix4().compose(
        new Vector3(top.x + 0.8, top.y + 1.9, top.z),
        new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 0.4),
        new Vector3(1, 1, 1),
      ),
    ),
  );
  return [...wallBanners, ...flags];
}

function corners(): [number, number][] {
  return [
    [-HALF, -HALF],
    [HALF, -HALF],
    [-HALF, HALF],
    [HALF, HALF],
  ];
}

function roofTops(): Vector3[] {
  return [
    ...corners().map(([x, z]) => new Vector3(x, TOWER_HEIGHT + 5.8, z)),
    new Vector3(0, KEEP_TOP + 1, -1),
  ];
}
