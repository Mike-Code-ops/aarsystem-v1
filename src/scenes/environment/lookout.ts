import {
  BoxGeometry,
  type BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  OctahedronGeometry,
} from 'three';
import { createSeededRandom } from '../../core/random';
import { ENVIRONMENT_COLORS as C } from './colors';
import { type GroundPoint, LOOKOUT, angleFromFront } from './layout';
import { lowPolyMaterial, merge, piece } from './lowPoly';

/** Top of the railing: low, so from the eyes it always shows below the targets. */
export const RAIL_HEIGHT = 0.45;
const PILLAR_EVERY = 8;
const BALUSTERS_PER_SPAN = 5;
const FLOWER_SEED = 4417;
const FLOWERS = 110;
const at = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z);

/** Rocks, flowers and grass of the meadow keep off the railing and its flower bed. */
export function isNearLookout(point: GroundPoint): boolean {
  const distance = Math.hypot(point.x, point.z);
  return (
    point.z < 0 &&
    angleFromFront(point) <= LOOKOUT.halfAngleDeg + 2 &&
    Math.abs(distance - (LOOKOUT.radius - 0.3)) < 0.9
  );
}

/** A point on the arc of the railing, `angle` radians from straight ahead (left is negative). */
function onArc(angle: number, radius: number): { x: number; z: number } {
  return { x: Math.sin(angle) * radius, z: -Math.cos(angle) * radius };
}

/**
 * The lookout at the front edge of the player's terrace: a low stone railing on an arc,
 * with a bed of soft white, yellow and lavender flowers along its inner side.
 */
export function createLookout(): Mesh {
  const lookout = new Mesh(merge([...railing(), ...flowerBed()]), lowPolyMaterial);
  lookout.name = 'lookout';
  return lookout;
}

function railing(): BufferGeometry[] {
  const half = (LOOKOUT.halfAngleDeg * Math.PI) / 180;
  const spans = Math.round((LOOKOUT.radius * half * 2) / 2.1);
  const step = (half * 2) / spans;
  const parts: BufferGeometry[] = [];
  for (let k = 0; k <= spans; k++) {
    const angle = -half + k * step;
    const { x, z } = onArc(angle, LOOKOUT.radius);
    const turn = new Matrix4().makeRotationY(-angle);
    const big = k === 0 || k === spans || k % PILLAR_EVERY === 0;
    const width = big ? 0.3 : 0.22;
    parts.push(
      piece(
        new BoxGeometry(width, RAIL_HEIGHT, width),
        C.stoneDark,
        at(x, RAIL_HEIGHT / 2, z).multiply(turn),
      ),
    );
    if (k === spans) {
      break;
    }
    // The span to the next pillar: a plinth, a top rail and round balusters between them.
    const middle = angle + step / 2;
    const chord = 2 * LOOKOUT.radius * Math.sin(step / 2);
    const mid = onArc(middle, LOOKOUT.radius * Math.cos(step / 2));
    const along = new Matrix4().makeRotationY(-middle);
    parts.push(
      piece(new BoxGeometry(chord, 0.1, 0.24), C.stoneDark, at(mid.x, 0.05, mid.z).multiply(along)),
      piece(
        new BoxGeometry(chord, 0.07, 0.2),
        C.stone,
        at(mid.x, RAIL_HEIGHT - 0.035, mid.z).multiply(along),
      ),
    );
    for (let b = 1; b <= BALUSTERS_PER_SPAN; b++) {
      const spot = onArc(angle + (step * b) / (BALUSTERS_PER_SPAN + 1), LOOKOUT.radius);
      parts.push(
        piece(
          new CylinderGeometry(0.035, 0.05, RAIL_HEIGHT - 0.17, 5),
          C.stone,
          at(spot.x, 0.1 + (RAIL_HEIGHT - 0.17) / 2, spot.z),
        ),
      );
    }
  }
  return parts;
}

/** Small flowers on short stems, with low leafy tufts, just inside the railing. */
function flowerBed(): BufferGeometry[] {
  const random = createSeededRandom(FLOWER_SEED);
  const half = ((LOOKOUT.halfAngleDeg - 2) * Math.PI) / 180;
  const parts: BufferGeometry[] = [];
  for (let k = 0; k < FLOWERS; k++) {
    const angle = -half + random() * half * 2;
    const { x, z } = onArc(angle, LOOKOUT.radius - 0.3 - random() * 0.45);
    const height = 0.14 + random() * 0.14;
    const petals = C.lookoutFlowers[Math.floor(random() * C.lookoutFlowers.length)];
    parts.push(
      piece(new ConeGeometry(0.015, height, 3), C.lookoutLeaves, at(x, height / 2, z)),
      piece(new OctahedronGeometry(0.06 + random() * 0.03, 0), petals, at(x, height, z)),
    );
    if (k % 3 === 0) {
      const tuft = new IcosahedronGeometry(0.13 + random() * 0.06, 0);
      tuft.scale(1.3, 0.55, 1.3);
      parts.push(piece(tuft, C.lookoutLeaves, at(x + 0.08, 0.05, z)));
    }
  }
  return parts;
}
