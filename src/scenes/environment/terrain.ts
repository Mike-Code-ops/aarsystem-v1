import {
  type BufferGeometry,
  Color,
  Float32BufferAttribute,
  Mesh,
  PlaneGeometry,
  Vector3,
} from 'three';
import { ENVIRONMENT_COLORS } from './colors';
import {
  CASTLE_POSITION,
  type GroundPoint,
  LOOKOUT,
  angleFromFront,
  flatness,
  lakeReach,
  valleyWeight,
} from './layout';
import { lowPolyMaterial, noise3 } from './lowPoly';
import { heightShade } from './motion';
import { PATH_HALF_WIDTH, PATH_LINE, distanceToLine } from './path';

const SIZE = 340;
// Odd on purpose: the player stands in the middle of a cell, never right above a vertex
// (with a vertex under the eyes, the emulated headset drew holes at the player's feet).
export const TERRAIN_SEGMENTS = 135;
/** Height between two terraces, in meters. */
export const TERRACE_STEP = 4;
/** Part of each step where the ground climbs: small, so the terraces end in rock walls. */
const CLIFF_SHARPNESS = 0.14;
/** The castle stands on a flat terrace this wide (radius). */
export const CASTLE_PAD_RADIUS = 26;
/** The dirt path runs as a raised road from the player's terrace to the castle's; the ground meets it this far from its edge. */
const PATH_SMOOTH = 5;
/** Faces steeper than this are rock, not grass. */
const ROCK_NORMAL_Y = 0.8;
/** How far the ground drops behind the lookout railing, and over how many meters. */
const LOOKOUT_DROP = TERRACE_STEP;
const LOOKOUT_SLOPE = 7;
/** The lake: its water lies this far under the valley floor, and its bottom deeper still. */
export const WATER_LEVEL = -TERRACE_STEP - 0.55;
const LAKE_BOTTOM = -TERRACE_STEP - 1.3;

let terraced = true;
let withValley = true;

/** Terraces on (the default) or the plain rolling ground of before (`?ocultar=terreno`). */
export function useTerraces(on: boolean): void {
  terraced = on;
}

/** The valley with the lake ahead (the default), or the lowland of before (`?ocultar=lago`). */
export function useValley(on: boolean): void {
  withValley = on;
}

/**
 * Ground height at (x, z). The player and the targets stand on a flat terrace at 0; around
 * it, terraces of grass at different heights end in rock walls. In front the ground drops,
 * so behind the targets there is only open sky and far mountains.
 */
export function terrainHeight(x: number, z: number): number {
  const shape = 1 - flatness({ x, z });
  if (!terraced) {
    return shape === 0 ? 0 : (rolling(x, z) + hills(x, z)) * shape;
  }
  const lookout = lookoutWeight(x, z);
  if (shape === 0 && lookout === 0) {
    return 0;
  }
  let height = terrace(levelField(x, z) * shape);
  height += (Math.min(height, lookoutDrop(x, z)) - height) * lookout;
  if (withValley) {
    height += (valleyFloor(x, z) - height) * valleyWeight({ x, z });
  }
  height += (pathLevel(x, z) - height) * pathWeight(x, z);
  const pad = 1 - smoothstep(CASTLE_PAD_RADIUS, CASTLE_PAD_RADIUS + 8, toCastle(x, z));
  return height + (castleLevel() - height) * pad;
}

/** Behind the lookout railing the ground falls at least a whole terrace, in a rocky slope. */
function lookoutDrop(x: number, z: number): number {
  return -LOOKOUT_DROP * smoothstep(LOOKOUT.edge, LOOKOUT.edge + LOOKOUT_SLOPE, Math.hypot(x, z));
}

/** One terrace down from the lookout, and down to the lake's bottom inside its edge. */
function valleyFloor(x: number, z: number): number {
  const floor = lookoutDrop(x, z);
  const lake = 1 - smoothstep(0.7, 1.05, lakeReach({ x, z }));
  return floor + (LAKE_BOTTOM - floor) * lake;
}

/** 1 just behind the railing, fading out past its ends and farther away. */
function lookoutWeight(x: number, z: number): number {
  const distance = Math.hypot(x, z);
  if (z >= 0 || distance <= LOOKOUT.edge) {
    return 0;
  }
  const { halfAngleDeg } = LOOKOUT;
  const wedge = 1 - smoothstep(halfAngleDeg - 10, halfAngleDeg + 2, angleFromFront({ x, z }));
  return wedge * (1 - smoothstep(24, 32, distance));
}

/** Steps a smooth height into terraces: flat at every multiple of the step, steep between. */
export function terrace(height: number): number {
  const level = Math.round(height / TERRACE_STEP);
  const offset = height / TERRACE_STEP - level;
  const climb = smoothstep(0.5 - CLIFF_SHARPNESS, 0.5, Math.abs(offset)) * 0.5;
  return (level + Math.sign(offset) * climb) * TERRACE_STEP;
}

/** Whether a point lies on a rock wall between terraces (nothing is planted there). */
export function isOnCliff({ x, z }: GroundPoint): boolean {
  const dx = terrainHeight(x + 1, z) - terrainHeight(x - 1, z);
  const dz = terrainHeight(x, z + 1) - terrainHeight(x, z - 1);
  return Math.hypot(dx, dz) / 2 > 0.6;
}

const CELL = SIZE / TERRAIN_SEGMENTS;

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

/**
 * A low-poly ground bent by terrainHeight: grass on the terraces, rock on the walls. Behind
 * the targets the grass is soft and dry-looking, so the green glow of a right answer stands
 * out.
 */
export function createTerrain(): Mesh {
  const geometry = new PlaneGeometry(SIZE, SIZE, TERRAIN_SEGMENTS, TERRAIN_SEGMENTS).toNonIndexed();
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    position.setY(i, terrainHeight(position.getX(i), position.getZ(i)));
  }
  paintGround(geometry);
  geometry.computeVertexNormals();
  const terrain = new Mesh(geometry, lowPolyMaterial);
  terrain.name = 'terrain';
  return terrain;
}

function paintGround(geometry: BufferGeometry): void {
  const positions = geometry.getAttribute('position').array;
  const greens = ENVIRONMENT_COLORS.grass.map((hex) => new Color(hex));
  const rocks = ENVIRONMENT_COLORS.cliff.map((hex) => new Color(hex));
  const soft = new Color(ENVIRONMENT_COLORS.softGrass);
  const shore = new Color(ENVIRONMENT_COLORS.shore);
  const color = new Color();
  const a = new Vector3();
  const b = new Vector3();
  const c = new Vector3();
  const colors = new Float32Array(positions.length);
  for (let i = 0; i < positions.length; i += 9) {
    a.fromArray(positions, i);
    b.fromArray(positions, i + 3);
    c.fromArray(positions, i + 6);
    const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    const x = (a.x + b.x + c.x) / 3;
    const y = (a.y + b.y + c.y) / 3;
    const z = (a.z + b.z + c.z) / 3;
    const pick = noise3(x * 0.08, 7.3, z * 0.08) * 0.5 + 0.5;
    if (withValley && isShore(x, y, z)) {
      color.copy(shore).multiplyScalar(0.92 + pick * 0.12);
    } else if (Math.abs(normal.y) < ROCK_NORMAL_Y) {
      // Bands of rock in a few warm greys.
      color.copy(rocks[Math.abs(Math.floor(y / 1.1 + pick * 2)) % rocks.length]);
    } else {
      const base =
        greens[Math.min(greens.length - 1, Math.floor((pick + y * 0.01) * greens.length))];
      color
        .copy(base)
        .lerp(soft, behindTargets(x, z) * 0.6)
        .multiplyScalar(heightShade(y));
    }
    for (let k = 0; k < 3; k++) {
      color.toArray(colors, i + k * 3);
    }
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
}

/** Sand and pebbles around the lake, from under the water to a little above it. */
function isShore(x: number, y: number, z: number): boolean {
  return y < WATER_LEVEL + 0.5 && lakeReach({ x, z }) < 1.15;
}

/** 1 in the wedge of ground seen behind the targets, fading out to the sides. */
function behindTargets(x: number, z: number): number {
  if (z > -6) {
    return 0;
  }
  const angle = angleFromFront({ x, z });
  return (1 - smoothstep(32, 52, angle)) * smoothstep(6, 12, -z);
}

function rolling(x: number, z: number): number {
  return noise3(x * 0.035, 0.5, z * 0.035) * 3 + noise3(x * 0.09, 3.7, z * 0.09) * 0.8;
}

function hills(x: number, z: number): number {
  const growth = smoothstep(30, 150, Math.hypot(x, z));
  return (noise3(x * 0.015, 9.1, z * 0.015) * 0.5 + 0.5) * 14 * growth;
}

/** The smooth shape the terraces are cut from: low around the player's terrace, high far. */
function levelField(x: number, z: number): number {
  const distance = Math.hypot(x, z);
  const front = frontWeight(x, z);
  const band = smoothstep(14, 26, distance) * (1 - smoothstep(60, 105, distance));
  const pockets = Math.min(Math.max(noise3(x * 0.03, 4.2, z * 0.03) * 1.6 + 0.2, 0), 1);
  const lowland = band * 9 * Math.max(front, pockets);
  return rolling(x, z) * 0.7 + hills(x, z) * (1 - front * 0.6) - lowland;
}

/** 1 straight ahead, fading out by 70 degrees: where the ground stays low. */
function frontWeight(x: number, z: number): number {
  if (z >= 0) {
    return 0;
  }
  return 1 - smoothstep(35, 70, angleFromFront({ x, z }));
}

let castleLevelCache: number | undefined;

function castleLevel(): number {
  castleLevelCache ??= terrace(levelField(CASTLE_POSITION.x, CASTLE_POSITION.z));
  return castleLevelCache;
}

/** Height of the raised path: from the player's terrace (0) to the castle's, evenly. */
function pathLevel(x: number, z: number): number {
  const along = 1 - (toCastle(x, z) - CASTLE_PAD_RADIUS) / (PATH_LENGTH - CASTLE_PAD_RADIUS);
  return castleLevel() * Math.min(Math.max(along, 0), 1);
}

function toCastle(x: number, z: number): number {
  return Math.hypot(x - CASTLE_POSITION.x, z - CASTLE_POSITION.z);
}

const PATH_LENGTH = toCastle(PATH_LINE[0].x, PATH_LINE[0].z);

const PATH_BOX = PATH_LINE.reduce(
  (box, { x, z }) => ({
    minX: Math.min(box.minX, x),
    maxX: Math.max(box.maxX, x),
    minZ: Math.min(box.minZ, z),
    maxZ: Math.max(box.maxZ, z),
  }),
  { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity },
);

/** 1 on the dirt path, 0 a few meters away from it. */
function pathWeight(x: number, z: number): number {
  const reach = PATH_HALF_WIDTH + PATH_SMOOTH;
  if (
    x < PATH_BOX.minX - reach ||
    x > PATH_BOX.maxX + reach ||
    z < PATH_BOX.minZ - reach ||
    z > PATH_BOX.maxZ + reach
  ) {
    return 0;
  }
  return 1 - smoothstep(PATH_HALF_WIDTH + 1, reach, distanceToLine({ x, z }, PATH_LINE));
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.min(Math.max((value - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}
