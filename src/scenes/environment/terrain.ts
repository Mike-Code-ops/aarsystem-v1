import { Color, Mesh, PlaneGeometry } from 'three';
import { ENVIRONMENT_COLORS } from './colors';
import { flatness } from './layout';
import { lowPolyMaterial, noise3, paintFaces } from './lowPoly';
import { heightShade } from './motion';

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

const CELL = SIZE / SEGMENTS;

/**
 * Height of the terrain mesh itself at (x, z): like terrainHeight at the grid corners, but
 * flat inside each triangle, as the mesh is drawn. Things laid on the ground (the path, the
 * shadows) use it so the ground never pokes through them.
 */
export function groundHeight(x: number, z: number): number {
  const gx = (x + SIZE / 2) / CELL;
  const gz = (z + SIZE / 2) / CELL;
  const ix = Math.floor(gx);
  const iz = Math.floor(gz);
  const u = gx - ix;
  const v = gz - iz;
  const corner = (cx: number, cz: number) =>
    terrainHeight(cx * CELL - SIZE / 2, cz * CELL - SIZE / 2);
  // Same split of each grid cell into two triangles as PlaneGeometry.
  if (u + v <= 1) {
    const h00 = corner(ix, iz);
    return h00 + (corner(ix + 1, iz) - h00) * u + (corner(ix, iz + 1) - h00) * v;
  }
  const h11 = corner(ix + 1, iz + 1);
  return h11 + (corner(ix, iz + 1) - h11) * (1 - u) + (corner(ix + 1, iz) - h11) * (1 - v);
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
  const color = new Color();
  // Lighter greens on the crests and darker ones in the valleys.
  paintFaces(geometry, (x, y, z) => {
    const pick = noise3(x * 0.08, 7.3, z * 0.08) * 0.5 + 0.5 + y * 0.01;
    const base = greens[Math.min(greens.length - 1, Math.max(0, Math.floor(pick * greens.length)))];
    return color.copy(base).multiplyScalar(heightShade(y));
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
