import {
  type BufferGeometry,
  Color,
  ConeGeometry,
  DodecahedronGeometry,
  InstancedMesh,
  Matrix4,
  Object3D,
  OctahedronGeometry,
} from 'three';
import type { RandomFn } from '../../core/types';
import { ENVIRONMENT_COLORS } from './colors';
import { type GroundPoint, isInPlayArea } from './layout';
import { lowPolyMaterial, merge, piece, roughen, windyLowPolyMaterial } from './lowPoly';
import type { Material } from 'three';
import { terrainHeight } from './terrain';

const MAX_ATTEMPTS_PER_POINT = 50;

/**
 * Points for low details: they only avoid the play area (and whatever `avoid` says), so
 * unlike trees they may sit in the forward view without hiding anything.
 */
function lowPoints(
  random: RandomFn,
  count: number,
  [minRadius, maxRadius]: [number, number],
  avoid: (point: GroundPoint) => boolean,
): GroundPoint[] {
  const points: GroundPoint[] = [];
  for (
    let attempt = 0;
    points.length < count && attempt < count * MAX_ATTEMPTS_PER_POINT;
    attempt++
  ) {
    const angle = random() * Math.PI * 2;
    const radius = Math.sqrt(minRadius ** 2 + random() * (maxRadius ** 2 - minRadius ** 2));
    const point = { x: Math.sin(angle) * radius, z: -Math.cos(angle) * radius };
    if (!isInPlayArea(point) && !avoid(point)) {
      points.push(point);
    }
  }
  return points;
}

/** One instanced mesh with a copy of the geometry at every point, turned, sized and tinted. */
function scatterCopies(
  name: string,
  geometry: BufferGeometry,
  points: readonly GroundPoint[],
  random: RandomFn,
  [minSize, maxSize]: [number, number],
  colorFor: () => Color,
  material: Material = lowPolyMaterial,
): InstancedMesh {
  const mesh = new InstancedMesh(geometry, material, points.length);
  mesh.name = name;
  const placer = new Object3D();
  points.forEach(({ x, z }, index) => {
    placer.position.set(x, terrainHeight(x, z), z);
    placer.rotation.set(0, random() * Math.PI * 2, 0);
    placer.scale.setScalar(minSize + random() * (maxSize - minSize));
    placer.updateMatrix();
    mesh.setMatrixAt(index, placer.matrix);
    mesh.setColorAt(index, colorFor());
  });
  mesh.computeBoundingSphere();
  return mesh;
}

function rockGeometry(): BufferGeometry {
  const rock = new DodecahedronGeometry(0.5, 0);
  roughen(rock, 0.3, 2, 5.5);
  return merge([piece(rock, ENVIRONMENT_COLORS.rock)]);
}

/** A flower is a white octahedron on a stem; each copy gets its petal color. */
function flowerGeometry(): BufferGeometry {
  return merge([
    piece(new OctahedronGeometry(0.12, 0), 0xffffff, new Matrix4().makeTranslation(0, 0.25, 0)),
    piece(new ConeGeometry(0.02, 0.25, 3), 0x4f8f3a, new Matrix4().makeTranslation(0, 0.12, 0)),
  ]);
}

/** Three thin blades of grass. */
function grassGeometry(): BufferGeometry {
  return merge(
    [-0.12, 0, 0.12].map((offset, index) =>
      piece(
        new ConeGeometry(0.06, 0.45 + index * 0.08, 3),
        ENVIRONMENT_COLORS.grass[3],
        new Matrix4().makeTranslation(offset, 0.22, offset * 0.5),
      ),
    ),
  );
}

/** Rocks, small flowers and grass tufts (that sway in the wind), each kind one instanced mesh. */
export function createProps(
  random: RandomFn,
  avoid: (point: GroundPoint) => boolean,
): { meshes: InstancedMesh[]; setTime(seconds: number): void } {
  const wind = windyLowPolyMaterial();
  const shade = () => new Color().setScalar(0.8 + random() * 0.3);
  const petals = ENVIRONMENT_COLORS.flowers.map((hex) => new Color(hex));
  const petal = () => petals[Math.floor(random() * petals.length)];
  const meshes = [
    scatterCopies(
      'rocks',
      rockGeometry(),
      lowPoints(random, 70, [7, 70], avoid),
      random,
      [0.5, 1.8],
      shade,
    ),
    scatterCopies(
      'flowers',
      flowerGeometry(),
      lowPoints(random, 320, [4, 45], avoid),
      random,
      [0.8, 1.4],
      petal,
    ),
    scatterCopies(
      'grass',
      grassGeometry(),
      lowPoints(random, 700, [3, 60], avoid),
      random,
      [0.8, 1.5],
      shade,
      wind.material,
    ),
  ];
  return { meshes, setTime: wind.setTime };
}
