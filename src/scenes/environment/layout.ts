import type { RandomFn } from '../../core/types';
import { EYE_HEIGHT } from '../viewport';

/** A point on the ground (y is the height, given by the terrain). */
export interface GroundPoint {
  readonly x: number;
  readonly z: number;
}

/**
 * Where the castle stands: far and to the front left, diagonal. About 46 degrees from the
 * front, so even the big castle never stands behind a target or its green glow.
 */
export const CASTLE_POSITION: GroundPoint = { x: -66, z: -63 };

/**
 * The lookout: the player's terrace ends ahead in a low stone railing on this arc (radius in
 * meters, half its angle in degrees), and the ground drops to the valley a little behind it.
 * Close enough that, from the eyes, the railing always shows below the targets.
 */
export const LOOKOUT = { radius: 8.2, halfAngleDeg: 60, edge: 9.2 } as const;

/**
 * Lowest edge of the targets seen from the eyes, in degrees (negative is below level): the
 * middle targets, 5.1 m away, with their 0.6 m faces grown to 1.1 times.
 */
export const TARGETS_BOTTOM_DEG = (Math.atan2(-0.6 * 1.1, Math.hypot(0.9, 5)) * 180) / Math.PI;

/** Degrees above (or below, negative) level of a point `height` high, `distance` away. */
export function sightElevation(distance: number, height: number): number {
  return (Math.atan2(height - EYE_HEIGHT, distance) * 180) / Math.PI;
}

/** The lake in the valley ahead: an ellipse (center and half-widths, in meters). */
export const LAKE = { x: 0, z: -60, radiusX: 26, radiusZ: 16 } as const;

/** 0 at the middle of the lake, 1 on its edge, more outside it. */
export function lakeReach({ x, z }: GroundPoint): number {
  return Math.hypot((x - LAKE.x) / LAKE.radiusX, (z - LAKE.z) / LAKE.radiusZ);
}

/**
 * The valley ahead, past the lookout: 1 in the middle, fading out to the sides and far away.
 */
export function valleyWeight({ x, z }: GroundPoint): number {
  const distance = Math.hypot(x, z);
  if (z >= 0 || distance <= LOOKOUT.edge) {
    return 0;
  }
  const angle = angleFromFront({ x, z });
  return (1 - smooth(38, 56, angle)) * (1 - smooth(84, 100, distance));
}

function smooth(edge0: number, edge1: number, value: number): number {
  const t = Math.min(Math.max((value - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}

/** Degrees between straight ahead and the direction of a point, on either side (0 to 180). */
export function angleFromFront({ x, z }: GroundPoint): number {
  return (Math.atan2(Math.abs(x), -z) * 180) / Math.PI;
}

/** Radius around the player that stays flat and empty. */
export const PLAYER_CLEAR_RADIUS = 6;
/** The area with the panels and the targets (which stand at z = -5), flat and empty. */
export const PLAY_AREA = { halfWidth: 9, nearZ: 3, farZ: -12 } as const;
/** Tall decoration stays out of this forward view, so the question and targets stand out. */
export const FRONT_VIEW = { halfAngleDeg: 40, distance: 45 } as const;
/** How far the ground takes to rise from flat to its full shape around the play area. */
export const FLAT_BLEND_DISTANCE = 12;

export function isInPlayArea({ x, z }: GroundPoint): boolean {
  const inFront = Math.abs(x) <= PLAY_AREA.halfWidth && z <= PLAY_AREA.nearZ && z >= PLAY_AREA.farZ;
  return inFront || Math.hypot(x, z) <= PLAYER_CLEAR_RADIUS;
}

export function isInFrontView({ x, z }: GroundPoint): boolean {
  if (z >= 0 || Math.hypot(x, z) > FRONT_VIEW.distance) {
    return false;
  }
  const angle = (Math.atan2(Math.abs(x), -z) * 180) / Math.PI;
  return angle <= FRONT_VIEW.halfAngleDeg;
}

/** Where nothing tall may stand: the play area and the forward view. */
export function isKeptClear(point: GroundPoint): boolean {
  return isInPlayArea(point) || isInFrontView(point);
}

/** 1 inside the play area, fading to 0 over FLAT_BLEND_DISTANCE: how flat the ground must be. */
export function flatness(point: GroundPoint): number {
  const distance = Math.min(distanceToFrontRect(point), distanceToPlayerCircle(point));
  const t = Math.min(Math.max(distance / FLAT_BLEND_DISTANCE, 0), 1);
  return 1 - t * t * (3 - 2 * t);
}

function distanceToFrontRect({ x, z }: GroundPoint): number {
  const dx = Math.max(Math.abs(x) - PLAY_AREA.halfWidth, 0);
  const dz = Math.max(z - PLAY_AREA.nearZ, PLAY_AREA.farZ - z, 0);
  return Math.hypot(dx, dz);
}

function distanceToPlayerCircle({ x, z }: GroundPoint): number {
  return Math.max(Math.hypot(x, z) - PLAYER_CLEAR_RADIUS, 0);
}

export interface ScatterOptions {
  readonly count: number;
  readonly random: RandomFn;
  readonly minRadius: number;
  readonly maxRadius: number;
  /** Extra rule for each point; by default only the kept-clear zone is avoided. */
  readonly accept?: (point: GroundPoint) => boolean;
  /** Smallest distance between two of the points (none by default). */
  readonly spacing?: number;
}

const MAX_ATTEMPTS_PER_POINT = 50;

/**
 * Random points on a ring around the player, evenly spread by area, that never fall in the
 * kept-clear zone. The same random sequence always gives the same points.
 */
export function scatter({
  count,
  random,
  minRadius,
  maxRadius,
  accept,
  spacing = 0,
}: ScatterOptions): GroundPoint[] {
  const points: GroundPoint[] = [];
  for (
    let attempt = 0;
    points.length < count && attempt < count * MAX_ATTEMPTS_PER_POINT;
    attempt++
  ) {
    const angle = random() * Math.PI * 2;
    // sqrt keeps the density even across the ring instead of crowding the centre.
    const radius = Math.sqrt(minRadius ** 2 + random() * (maxRadius ** 2 - minRadius ** 2));
    const point = { x: Math.sin(angle) * radius, z: -Math.cos(angle) * radius };
    const crowded = points.some(
      (other) => Math.hypot(other.x - point.x, other.z - point.z) < spacing,
    );
    if (!crowded && !isKeptClear(point) && (accept?.(point) ?? true)) {
      points.push(point);
    }
  }
  return points;
}
