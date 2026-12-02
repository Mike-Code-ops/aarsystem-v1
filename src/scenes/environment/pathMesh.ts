import {
  BufferGeometry,
  Color,
  DodecahedronGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  Object3D,
  Vector3,
} from 'three';
import type { RandomFn } from '../../core/types';
import { CASTLE_POSITION } from './castle';
import { ENVIRONMENT_COLORS } from './colors';
import type { GroundPoint } from './layout';
import { lowPolyMaterial, merge, paintFaces, piece, roughen } from './lowPoly';
import {
  PATH_CLEARANCE,
  PATH_HALF_WIDTH,
  PATH_START,
  distanceToLine,
  pathCenterline,
} from './path';
import { groundHeight } from './terrain';

const SEGMENTS = 60;
const LIFT = 0.08;
const STONES = 40;
// Ends in front of the gate, which faces the player.
const GATE_GAP = 10;

const castleDistance = Math.hypot(CASTLE_POSITION.x, CASTLE_POSITION.z);
export const PATH_END: GroundPoint = {
  x: CASTLE_POSITION.x * (1 - GATE_GAP / castleDistance),
  z: CASTLE_POSITION.z * (1 - GATE_GAP / castleDistance),
};
export const PATH_LINE = pathCenterline(PATH_START, PATH_END, SEGMENTS);

export function isNearPath(point: GroundPoint): boolean {
  return distanceToLine(point, PATH_LINE) < PATH_CLEARANCE;
}

/**
 * Takes out the copies of an instanced mesh that stand on the path. Done after placing them,
 * so the rest of the scenery keeps exactly the places it had before the path existed.
 */
export function clearPath(mesh: InstancedMesh): InstancedMesh {
  const matrix = new Matrix4();
  const color = new Color();
  const position = new Vector3();
  let kept = 0;
  for (let index = 0; index < mesh.count; index++) {
    mesh.getMatrixAt(index, matrix);
    position.setFromMatrixPosition(matrix);
    if (isNearPath({ x: position.x, z: position.z })) {
      continue;
    }
    mesh.setMatrixAt(kept, matrix);
    if (mesh.instanceColor) {
      mesh.getColorAt(index, color);
      mesh.setColorAt(kept, color);
    }
    kept++;
  }
  mesh.count = kept;
  mesh.computeBoundingSphere();
  return mesh;
}

/** Dirt path from beside the player to the castle, with stones along its edges. */
export function createPath(random: RandomFn): Group {
  const path = new Group();
  path.name = 'path';
  path.add(new Mesh(ribbon(random), lowPolyMaterial), stones(random));
  return path;
}

/** A strip that follows the ground, slightly above it, in shades of dirt. */
function ribbon(random: RandomFn): BufferGeometry {
  const edges = PATH_LINE.map((point, index) => {
    const next = PATH_LINE[Math.min(index + 1, PATH_LINE.length - 1)];
    const previous = PATH_LINE[Math.max(index - 1, 0)];
    const dx = next.x - previous.x;
    const dz = next.z - previous.z;
    const length = Math.hypot(dx, dz);
    const side = { x: (-dz / length) * PATH_HALF_WIDTH, z: (dx / length) * PATH_HALF_WIDTH };
    return [
      { x: point.x + side.x, z: point.z + side.z },
      { x: point.x - side.x, z: point.z - side.z },
    ];
  });
  const positions: number[] = [];
  const vertex = ({ x, z }: GroundPoint) => positions.push(x, groundHeight(x, z) + LIFT, z);
  for (let i = 0; i < edges.length - 1; i++) {
    const [a, b] = edges[i];
    const [c, d] = edges[i + 1];
    [a, c, b, b, c, d].forEach(vertex);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  const dirt = ENVIRONMENT_COLORS.dirt.map((hex) => new Color(hex));
  paintFaces(geometry, () => dirt[Math.floor(random() * dirt.length)]);
  geometry.computeVertexNormals();
  return geometry;
}

function stones(random: RandomFn): InstancedMesh {
  const stone = new DodecahedronGeometry(0.25, 0);
  roughen(stone, 0.35, 3, 8.2);
  const mesh = new InstancedMesh(
    merge([piece(stone, ENVIRONMENT_COLORS.pathStone)]),
    lowPolyMaterial,
    STONES,
  );
  const placer = new Object3D();
  const tint = new Color();
  for (let index = 0; index < STONES; index++) {
    const along = PATH_LINE[1 + Math.floor(random() * (PATH_LINE.length - 2))];
    const angle = random() * Math.PI * 2;
    const offset = PATH_HALF_WIDTH + 0.2 + random() * 0.4;
    const x = along.x + Math.cos(angle) * offset;
    const z = along.z + Math.sin(angle) * offset;
    placer.position.set(x, groundHeight(x, z), z);
    placer.rotation.set(0, random() * Math.PI, 0);
    placer.scale.set(1 + random(), 0.6 + random() * 0.4, 1 + random());
    placer.updateMatrix();
    mesh.setMatrixAt(index, placer.matrix);
    mesh.setColorAt(index, tint.setScalar(0.85 + random() * 0.25));
  }
  mesh.computeBoundingSphere();
  return mesh;
}
