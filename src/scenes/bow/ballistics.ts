import type { Point3 } from '../objects/arrowFlight';

/** Arrow flight with gravity, as pure functions. Targets face the player (+Z). */

export const GRAVITY = 9.8;
const STEP = 1 / 240;
const MAX_SECONDS = 3;

/** A round thing to hit, facing +Z: a target face, or a button. */
export interface Disc {
  readonly center: Point3;
  readonly radius: number;
  /** Extra margin around it that still counts as hitting it (assisted aim). */
  readonly assist: number;
}

export type FlightEnd =
  | { readonly kind: 'disc'; readonly index: number; readonly point: Point3; readonly time: number }
  | { readonly kind: 'ground'; readonly point: Point3; readonly time: number };

export function positionAt(start: Point3, velocity: Point3, seconds: number): Point3 {
  return {
    x: start.x + velocity.x * seconds,
    y: start.y + velocity.y * seconds - 0.5 * GRAVITY * seconds * seconds,
    z: start.z + velocity.z * seconds,
  };
}

/**
 * Follows the arrow until it crosses a disc (or passes close enough to one) or reaches the
 * ground. When it passes near several, the closest center wins. The ground is flat at 0
 * unless `groundAt` says it is lower there (past the lookout, the arrow falls to the valley).
 */
export function simulateFlight(
  start: Point3,
  velocity: Point3,
  discs: readonly Disc[],
  groundAt: (x: number, z: number) => number = () => 0,
): FlightEnd {
  let previous = start;
  for (let time = STEP; time <= MAX_SECONDS; time += STEP) {
    const current = positionAt(start, velocity, time);
    const hit = crossing(previous, current, time, discs);
    if (hit) {
      return hit;
    }
    // The ground is only looked up once the arrow is low, so a flight stays cheap.
    const groundY = current.y <= 0 ? Math.min(groundAt(current.x, current.z), 0) : 0;
    if (current.y <= groundY) {
      const fraction = (previous.y - groundY) / (previous.y - current.y);
      return {
        kind: 'ground',
        point: lerp(previous, current, fraction),
        time: time - STEP + STEP * fraction,
      };
    }
    previous = current;
  }
  const groundY = Math.min(groundAt(previous.x, previous.z), 0);
  return { kind: 'ground', point: { ...previous, y: groundY }, time: MAX_SECONDS };
}

function crossing(
  a: Point3,
  b: Point3,
  time: number,
  discs: readonly Disc[],
): FlightEnd | undefined {
  let best: FlightEnd | undefined;
  let bestDistance = Infinity;
  discs.forEach((disc, index) => {
    const { z } = disc.center;
    if (!(a.z > z && b.z <= z)) {
      return;
    }
    const fraction = (a.z - z) / (a.z - b.z);
    const point = lerp(a, b, fraction);
    const distance = Math.hypot(point.x - disc.center.x, point.y - disc.center.y);
    if (distance <= disc.radius + disc.assist && distance < bestDistance) {
      bestDistance = distance;
      best = { kind: 'disc', index, point, time: time - STEP + STEP * fraction };
    }
  });
  return best;
}

/**
 * Where the arrow should stick: on the disc itself, even when assisted aim counted a near
 * miss as a hit. Points already on the disc stay where they are.
 */
export function landingPoint(end: FlightEnd, discs: readonly Disc[]): Point3 {
  if (end.kind !== 'disc') {
    return end.point;
  }
  const { center, radius } = discs[end.index];
  const dx = end.point.x - center.x;
  const dy = end.point.y - center.y;
  const distance = Math.hypot(dx, dy);
  const limit = radius * 0.9;
  if (distance <= limit) {
    return end.point;
  }
  return {
    x: center.x + (dx / distance) * limit,
    y: center.y + (dy / distance) * limit,
    z: center.z,
  };
}

/**
 * The path the arrow follows on screen, from 0 to 1: the real gravity curve, gently bent at
 * the end so it lands exactly on `landing`.
 */
export function flightPath(
  start: Point3,
  velocity: Point3,
  end: FlightEnd,
  landing: Point3,
): (progress: number) => Point3 {
  const fix = {
    x: landing.x - end.point.x,
    y: landing.y - end.point.y,
    z: landing.z - end.point.z,
  };
  return (progress) => {
    const p = Math.min(Math.max(progress, 0), 1);
    const point = positionAt(start, velocity, end.time * p);
    const bend = p * p;
    return { x: point.x + fix.x * bend, y: point.y + fix.y * bend, z: point.z + fix.z * bend };
  };
}

/** Share of the path the aiming guide draws: it stops before the target, off its number. */
export const GUIDE_SHARE = 0.85;

/** Points of the faint guide that shows where the arrow will go while the bow is drawn. */
export function guidePoints(
  start: Point3,
  velocity: Point3,
  end: FlightEnd,
  count: number,
): Point3[] {
  return Array.from({ length: count }, (_, index) =>
    positionAt(start, velocity, (end.time * GUIDE_SHARE * index) / (count - 1)),
  );
}

function lerp(a: Point3, b: Point3, t: number): Point3 {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
}
