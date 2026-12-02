/** Where the arrow is during its short flight, kept pure so it can be tested. */

export interface Point3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** The arrow always lands in under half a second, whatever the distance. */
export const MAX_FLIGHT_SECONDS = 0.45;
const MIN_FLIGHT_SECONDS = 0.2;
const SPEED = 14;
/** Height of the small arc at the middle of a 5 m flight. */
const ARC_PER_METER = 0.05;

export function flightSeconds(from: Point3, to: Point3): number {
  const distance = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
  return Math.min(MAX_FLIGHT_SECONDS, Math.max(MIN_FLIGHT_SECONDS, distance / SPEED));
}

/** Position at progress t (0 to 1): a straight line lifted by a gentle arc. */
export function arrowPosition(from: Point3, to: Point3, t: number): Point3 {
  const p = Math.min(Math.max(t, 0), 1);
  const distance = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
  const lift = 4 * p * (1 - p) * distance * ARC_PER_METER;
  return {
    x: from.x + (to.x - from.x) * p,
    y: from.y + (to.y - from.y) * p + lift,
    z: from.z + (to.z - from.z) * p,
  };
}
