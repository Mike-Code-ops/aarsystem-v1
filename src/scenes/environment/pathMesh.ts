import {
  BufferGeometry,
  Color,
  DodecahedronGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  Object3D,
} from 'three';
import type { RandomFn } from '../../core/types';
import { ENVIRONMENT_COLORS } from './colors';
import type { GroundPoint } from './layout';
import { lowPolyMaterial, merge, paintFaces, piece, roughen } from './lowPoly';
import { removeCopies } from './instances';
import { PATH_HALF_WIDTH, PATH_LINE, isNearPath } from './path';
import { groundHeight } from './terrain';

const LIFT = 0.08;
const STONES = 40;

/** Takes out the copies of an instanced mesh that stand on the path. */
export function clearPath(mesh: InstancedMesh): InstancedMesh {
  return removeCopies(mesh, isNearPath);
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
