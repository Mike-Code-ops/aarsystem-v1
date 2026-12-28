import {
  type BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Object3D,
  Quaternion,
  Vector3,
} from 'three';
import type { RandomFn } from '../../core/types';
import { ENVIRONMENT_COLORS } from './colors';
import { type GroundPoint, scatter } from './layout';
import { lowPolyMaterial, merge, piece, roughen } from './lowPoly';
import { terrainHeight } from './terrain';

const translate = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z);

/** How far each kind of tree spreads around its trunk at size 1: pine, round and tall pine. */
export const TREE_CROWN_RADII = [1.3, 1.6, 1.0] as const;

/** Pine: trunk and two stacked cones. Base at y = 0, about 4 m tall. */
export function pineGeometry(): BufferGeometry {
  const [dark, light] = ENVIRONMENT_COLORS.pine;
  return merge([
    piece(new CylinderGeometry(0.15, 0.22, 1.2, 5), ENVIRONMENT_COLORS.trunk, translate(0, 0.6, 0)),
    piece(new ConeGeometry(1.3, 2.2, 7), dark, translate(0, 1.9, 0)),
    piece(new ConeGeometry(0.95, 1.8, 7), light, translate(0, 3.0, 0)),
  ]);
}

/** Round tree: trunk and a lumpy icosahedron crown. Base at y = 0, about 4 m tall. */
export function roundTreeGeometry(): BufferGeometry {
  const crown = new IcosahedronGeometry(1.4, 0);
  roughen(crown, 0.25, 1.3, 2.4);
  return merge([
    piece(new CylinderGeometry(0.18, 0.26, 1.6, 5), ENVIRONMENT_COLORS.trunk, translate(0, 0.8, 0)),
    piece(crown, ENVIRONMENT_COLORS.leaves[0], translate(0, 2.6, 0)),
  ]);
}

/** Tall, slender pine for variety. */
function tallPineGeometry(): BufferGeometry {
  const [dark] = ENVIRONMENT_COLORS.pine;
  return merge([
    piece(new CylinderGeometry(0.14, 0.2, 1.6, 5), ENVIRONMENT_COLORS.trunk, translate(0, 0.8, 0)),
    piece(new ConeGeometry(1.0, 2.4, 6), dark, translate(0, 2.2, 0)),
    piece(new ConeGeometry(0.8, 2.0, 6), dark, translate(0, 3.4, 0)),
    piece(new ConeGeometry(0.55, 1.6, 6), dark, translate(0, 4.5, 0)),
  ]);
}

/** Places copies of one geometry on the ground: random turn, size and a slight tint. */
export function plant(
  geometry: BufferGeometry,
  points: readonly GroundPoint[],
  random: RandomFn,
  scale: [number, number],
): InstancedMesh {
  const mesh = new InstancedMesh(geometry, lowPolyMaterial, points.length);
  const placer = new Object3D();
  const tint = new Color();
  points.forEach(({ x, z }, index) => {
    const size = scale[0] + random() * (scale[1] - scale[0]);
    placer.position.set(x, terrainHeight(x, z) - 0.05, z);
    placer.quaternion.copy(
      new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), random() * 6.28),
    );
    placer.scale.setScalar(size);
    placer.updateMatrix();
    mesh.setMatrixAt(index, placer.matrix);
    mesh.setColorAt(index, tint.setScalar(0.85 + random() * 0.3));
  });
  mesh.computeBoundingSphere();
  return mesh;
}

/** Three kinds of trees, more of them farther away, never in the kept-clear zone. */
export function createTrees(
  random: RandomFn,
  avoid: (point: GroundPoint) => boolean,
): InstancedMesh[] {
  const ring = (count: number, minRadius: number, maxRadius: number) =>
    scatter({ count, random, minRadius, maxRadius, accept: (point) => !avoid(point) });
  const near = ring(60, 18, 40);
  const far = ring(170, 40, 115);
  const all = [...near, ...far];
  const third = Math.ceil(all.length / 3);
  return [
    plant(pineGeometry(), all.slice(0, third), random, [0.9, 1.6]),
    plant(roundTreeGeometry(), all.slice(third, third * 2), random, [0.9, 1.5]),
    plant(tallPineGeometry(), all.slice(third * 2), random, [1.0, 1.7]),
  ].map((mesh, index) => Object.assign(mesh, { name: `trees-${index}` }));
}
