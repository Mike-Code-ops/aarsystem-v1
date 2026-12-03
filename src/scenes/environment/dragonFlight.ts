/**
 * When and where the dragon flies: now and then, high and far, only to the sides and behind
 * the player, on every screen. Never across the front, where the panels and targets are.
 */

export const DRAGON_FIRST_PASS_S = 25;
export const DRAGON_PERIOD_S = 70;
export const DRAGON_PASS_S = 22;
/** The dragon never comes closer than this angle to straight ahead (in degrees). */
export const DRAGON_MIN_ANGLE_DEG = 100;
const MAX_ANGLE_DEG = 360 - DRAGON_MIN_ANGLE_DEG;
const FAR_RADIUS = 175;
const NEAR_RADIUS = 90;
const BASE_HEIGHT = 30;
const FLAP_HZ = 1.4;

export interface DragonPose {
  readonly visible: boolean;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Turn around Y so the dragon faces where it flies. */
  readonly heading: number;
  /** Wing angle in radians. */
  readonly flap: number;
}

const HIDDEN: DragonPose = { visible: false, x: 0, y: -100, z: 0, heading: 0, flap: 0 };

/** `seconds` is the steady scenery time since the game opened. */
export function dragonPose(seconds: number): DragonPose {
  const since = seconds - DRAGON_FIRST_PASS_S;
  if (since < 0) {
    return HIDDEN;
  }
  const pass = Math.floor(since / DRAGON_PERIOD_S);
  const inPass = since - pass * DRAGON_PERIOD_S;
  if (inPass > DRAGON_PASS_S) {
    return HIDDEN;
  }
  // Every other pass goes the other way round, so it does not always look the same.
  const progress = inPass / DRAGON_PASS_S;
  const forward = pass % 2 === 0;
  const here = pointOnArc(forward ? progress : 1 - progress);
  const next = pointOnArc(forward ? progress + 0.001 : 1 - progress - 0.001);
  return {
    visible: true,
    ...here,
    heading: Math.atan2(next.x - here.x, next.z - here.z),
    flap: Math.sin(seconds * FLAP_HZ * Math.PI * 2) * 0.6,
  };
}

/** Angle from straight ahead, clockwise from above, in degrees (0 is -Z). */
export function angleFromFront(x: number, z: number): number {
  const degrees = (Math.atan2(x, -z) * 180) / Math.PI;
  return degrees < 0 ? degrees + 360 : degrees;
}

/** Comes in from far away (in the haze), is closest behind the player, then leaves. */
function pointOnArc(progress: number): { x: number; y: number; z: number } {
  const p = Math.min(Math.max(progress, 0), 1);
  const angle =
    ((DRAGON_MIN_ANGLE_DEG + (MAX_ANGLE_DEG - DRAGON_MIN_ANGLE_DEG) * p) * Math.PI) / 180;
  const radius = FAR_RADIUS - (FAR_RADIUS - NEAR_RADIUS) * Math.sin(p * Math.PI);
  return {
    x: Math.sin(angle) * radius,
    y: BASE_HEIGHT + Math.sin(p * Math.PI * 2) * 5,
    z: -Math.cos(angle) * radius,
  };
}
