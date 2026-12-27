import { CASTLE_POSITION, type GroundPoint } from './layout';

/** Starts beside the player, to the left of the targets, and ends at the castle gate. */
export const PATH_START: GroundPoint = { x: -5, z: 0.5 };
/** Half the width of the dirt path. */
export const PATH_HALF_WIDTH = 1.1;
/** Trees and props keep this far from the middle of the path. */
export const PATH_CLEARANCE = 3;
const WIGGLE = 4;
const SEGMENTS = 60;
// Ends in front of the gate, which faces the player.
const GATE_GAP = 10;

/**
 * Middle line of the path: a gentle S between two points. The bends are zero at both ends,
 * so the path starts and finishes exactly where asked.
 */
export function pathCenterline(
  from: GroundPoint,
  to: GroundPoint,
  segments: number,
): GroundPoint[] {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const length = Math.hypot(dx, dz);
  // Unit vector across the path, to bend it sideways.
  const side = { x: -dz / length, z: dx / length };
  return Array.from({ length: segments + 1 }, (_, index) => {
    const t = index / segments;
    const bend = Math.sin(t * Math.PI * 2) * Math.sin(t * Math.PI) * WIGGLE;
    return { x: from.x + dx * t + side.x * bend, z: from.z + dz * t + side.z * bend };
  });
}

const castleDistance = Math.hypot(CASTLE_POSITION.x, CASTLE_POSITION.z);
export const PATH_END: GroundPoint = {
  x: CASTLE_POSITION.x * (1 - GATE_GAP / castleDistance),
  z: CASTLE_POSITION.z * (1 - GATE_GAP / castleDistance),
};
/** Middle line of the dirt path, from beside the player to the castle gate. */
export const PATH_LINE = pathCenterline(PATH_START, PATH_END, SEGMENTS);

export function isNearPath(point: GroundPoint): boolean {
  return distanceToLine(point, PATH_LINE) < PATH_CLEARANCE;
}

/** Shortest distance from a point to a line made of segments. */
export function distanceToLine(point: GroundPoint, line: readonly GroundPoint[]): number {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    best = Math.min(best, distanceToSegment(point, line[i], line[i + 1]));
  }
  return best;
}

function distanceToSegment(p: GroundPoint, a: GroundPoint, b: GroundPoint): number {
  const abx = b.x - a.x;
  const abz = b.z - a.z;
  const lengthSq = abx * abx + abz * abz;
  const t = lengthSq === 0 ? 0 : ((p.x - a.x) * abx + (p.z - a.z) * abz) / lengthSq;
  const clamped = Math.min(Math.max(t, 0), 1);
  return Math.hypot(p.x - (a.x + abx * clamped), p.z - (a.z + abz * clamped));
}
