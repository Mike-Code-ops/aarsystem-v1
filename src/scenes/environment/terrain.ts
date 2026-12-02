import { Color, Mesh, PlaneGeometry } from 'three';
import { ENVIRONMENT_COLORS } from './colors';
import { flatness } from './layout';
import { lowPolyMaterial, noise3, paintFaces } from './lowPoly';

const SIZE = 340;
const SEGMENTS = 85;

/** Ground height at (x, z): flat at 0 in the play area, rolling hills that grow far away. */
export function terrainHeight(x: number, z: number): number {
  const shape = 1 - flatness({ x, z });
  if (shape === 0) {
    return 0;
  }
  const distance = Math.hypot(x, z);
  const rolling = noise3(x * 0.035, 0.5, z * 0.035) * 3 + noise3(x * 0.09, 3.7, z * 0.09) * 0.8;
  const growth = smoothstep(30, 150, distance);
  const hills = (noise3(x * 0.015, 9.1, z * 0.015) * 0.5 + 0.5) * 14 * growth;
  return (rolling + hills) * shape;
}

/** A low-poly ground: a plane bent by terrainHeight, with varied greens per face. */
export function createTerrain(): Mesh {
  const geometry = new PlaneGeometry(SIZE, SIZE, SEGMENTS, SEGMENTS).toNonIndexed();
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    position.setY(i, terrainHeight(position.getX(i), position.getZ(i)));
  }
  const greens = ENVIRONMENT_COLORS.grass.map((hex) => new Color(hex));
  paintFaces(geometry, (x, y, z) => {
    const pick = noise3(x * 0.08, 7.3, z * 0.08) * 0.5 + 0.5 + y * 0.01;
    return greens[Math.min(greens.length - 1, Math.max(0, Math.floor(pick * greens.length)))];
  });
  geometry.computeVertexNormals();
  const terrain = new Mesh(geometry, lowPolyMaterial);
  terrain.name = 'terrain';
  return terrain;
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.min(Math.max((value - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}
