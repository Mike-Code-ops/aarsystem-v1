/**
 * When and where the dragon flies, on two routes. On the welcome screen it crosses the sky
 * in front every 10 to 15 seconds, above the title, so it is seen on any screen. While
 * playing it passes far, only to the sides and behind, every 40 seconds or so: never across
 * the panel or the targets, so it does not distract from the question.
 */

export type DragonRoute = 'front' | 'far';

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

const EYE_HEIGHT = 1.6;
const FLAP_HZ = 1.4;
const HIDDEN: DragonPose = { visible: false, x: 0, y: -100, z: 0, heading: 0, flap: 0 };

/** Far route (playing): first pass, period and length of each pass, in seconds. */
export const FAR_FIRST_PASS_S = 15;
export const FAR_PERIOD_S = 40;
export const FAR_PASS_S = 16;
/** The far route never comes closer than this angle to straight ahead (in degrees). */
export const FAR_MIN_ANGLE_DEG = 100;

/** Front route (welcome): first pass, the gaps between passes and the length of a pass. */
export const FRONT_FIRST_PASS_S = 4;
export const FRONT_GAPS_S = [11, 14, 10, 13, 15, 12];
export const FRONT_PASS_S = 7;
/**
 * The front route is a straight line across the sky at a fixed depth, so it stays at one
 * height on screen: above the title and inside a desktop view. The ends are far, in the haze.
 */
export const FRONT_DEPTH = 60;
export const FRONT_HALF_WIDTH = 110;
export const FRONT_SCREEN_ANGLE_DEG = 32.5;

/** `seconds` counts from the moment the route started (the scene changed). */
export function dragonPose(seconds: number, route: DragonRoute): DragonPose {
  const pass = route === 'front' ? frontPass(seconds) : farPass(seconds);
  if (!pass) {
    return HIDDEN;
  }
  // Every other pass goes the other way round, so it does not always look the same.
  const progress = pass.forward ? pass.progress : 1 - pass.progress;
  const step = pass.forward ? 0.001 : -0.001;
  const point = route === 'front' ? frontPoint : farPoint;
  const here = point(progress);
  const next = point(progress + step);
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

/**
 * How high a point looks from the eye, on a view looking straight ahead (in degrees): points
 * at the same height and depth look equally high, wherever they are from left to right.
 */
export function screenAngle(y: number, z: number): number {
  return (Math.atan2(y - EYE_HEIGHT, -z) * 180) / Math.PI;
}

interface Pass {
  readonly progress: number;
  readonly forward: boolean;
}

function farPass(seconds: number): Pass | undefined {
  const since = seconds - FAR_FIRST_PASS_S;
  if (since < 0) {
    return undefined;
  }
  const index = Math.floor(since / FAR_PERIOD_S);
  const inPass = since - index * FAR_PERIOD_S;
  return inPass > FAR_PASS_S
    ? undefined
    : { progress: inPass / FAR_PASS_S, forward: index % 2 === 0 };
}

function frontPass(seconds: number): Pass | undefined {
  let start = FRONT_FIRST_PASS_S;
  for (let index = 0; start <= seconds; index++) {
    const inPass = seconds - start;
    if (inPass <= FRONT_PASS_S) {
      return { progress: inPass / FRONT_PASS_S, forward: index % 2 === 0 };
    }
    start += FRONT_GAPS_S[index % FRONT_GAPS_S.length];
  }
  return undefined;
}

/** Comes in from far away (in the haze), is closest behind the player, then leaves. */
function farPoint(progress: number): { x: number; y: number; z: number } {
  const p = clamp01(progress);
  const maxAngle = 360 - FAR_MIN_ANGLE_DEG;
  const angle = ((FAR_MIN_ANGLE_DEG + (maxAngle - FAR_MIN_ANGLE_DEG) * p) * Math.PI) / 180;
  const radius = 175 - 85 * Math.sin(p * Math.PI);
  return {
    x: Math.sin(angle) * radius,
    y: 30 + Math.sin(p * Math.PI * 2) * 5,
    z: -Math.cos(angle) * radius,
  };
}

/** Straight across the sky ahead, from left to right, at one height and depth. */
function frontPoint(progress: number): { x: number; y: number; z: number } {
  const p = clamp01(progress);
  return {
    x: -FRONT_HALF_WIDTH + 2 * FRONT_HALF_WIDTH * p,
    y: EYE_HEIGHT + FRONT_DEPTH * Math.tan((FRONT_SCREEN_ANGLE_DEG * Math.PI) / 180),
    z: -FRONT_DEPTH,
  };
}

function clamp01(value: number): number {
  return Math.min(Math.max(value, 0), 1);
}
