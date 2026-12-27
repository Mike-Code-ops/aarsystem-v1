import { BoxGeometry, type BufferGeometry, Matrix4, Mesh, TorusGeometry } from 'three';
import { ENVIRONMENT_COLORS as C } from './colors';
import type { GroundPoint } from './layout';
import { lowPolyMaterial, merge, piece } from './lowPoly';
import { distanceToLine } from './path';
import { terrainHeight } from './terrain';

/** Behind and to the left, over a gap between two terraces at the same height. */
export const BRIDGE_ENDS: readonly [GroundPoint, GroundPoint] = [
  { x: -37, z: 18 },
  { x: -8, z: 18 },
];
const WIDTH = 3.2;
const DECK = 0.6;
const at = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z);

export function isNearBridge(point: GroundPoint): boolean {
  return distanceToLine(point, BRIDGE_ENDS) < WIDTH + 1;
}

/** A stone bridge with low walls, resting on two piers, with an arch under its middle. */
export function createBridge(): Mesh {
  const [from, to] = BRIDGE_ENDS;
  const level = Math.max(terrainHeight(from.x, from.z), terrainHeight(to.x, to.z));
  const length = Math.hypot(to.x - from.x, to.z - from.z);
  const place = at((from.x + to.x) / 2, level, (from.z + to.z) / 2).multiply(
    new Matrix4().makeRotationY(Math.atan2(to.x - from.x, to.z - from.z)),
  );
  const bridge = new Mesh(
    merge(parts(length).map((part) => part.applyMatrix4(place))),
    lowPolyMaterial,
  );
  bridge.name = 'bridge';
  return bridge;
}

/** The bridge along +Z, its deck on top of y = 0. */
function parts(length: number): BufferGeometry[] {
  const half = length / 2;
  const deep = 6;
  const arch = half * 0.42;
  const pieces: BufferGeometry[] = [
    piece(new BoxGeometry(WIDTH, DECK, length + 2), C.stone, at(0, DECK / 2 - 0.1, 0)),
    // The arch under the middle, its top against the deck, and two piers down into the gap.
    piece(
      new TorusGeometry(arch, 0.7, 4, 10, Math.PI).rotateY(Math.PI / 2),
      C.stoneDark,
      at(0, -0.4 - arch, 0),
    ),
    piece(new BoxGeometry(WIDTH - 0.4, deep, 1.6), C.stoneDark, at(0, -deep / 2, -arch)),
    piece(new BoxGeometry(WIDTH - 0.4, deep, 1.6), C.stoneDark, at(0, -deep / 2, arch)),
  ];
  // Low walls on both sides, in blocks.
  for (const side of [-1, 1]) {
    for (let z = -half; z < half; z += 2) {
      pieces.push(
        piece(
          new BoxGeometry(0.4, 0.8, 1.9),
          C.stoneDark,
          at(side * (WIDTH / 2 - 0.2), DECK + 0.3, z + 1),
        ),
      );
    }
  }
  return pieces;
}
