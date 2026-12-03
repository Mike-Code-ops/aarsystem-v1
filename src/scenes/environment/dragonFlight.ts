/**
 * When and where the dragon flies: one full lap around the player, farther than the
 * mountains and higher than their peaks, so it looks small, like something in the
 * background. Then it is gone for a while and comes back for another lap.
 */

export const DRAGON_FIRST_LAP_S = 20;
export const DRAGON_LAP_S = 40;
/** Time with no dragon between two laps. */
export const DRAGON_GAP_S = 55;
export const DRAGON_PERIOD_S = DRAGON_LAP_S + DRAGON_GAP_S;
/** It fades in and out behind the player, so it never pops into view. */
export const DRAGON_FADE_S = 3;
export const DRAGON_RADIUS = 185;
/** Lowest behind the player, highest in front, where it must stay above the panels. */
const LOW_Y = 80;
const HIGH_Y = 118;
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
  /** 0 to 1: it fades in at the start of a lap and out at the end. */
  readonly opacity: number;
}

const HIDDEN: DragonPose = {
  visible: false,
  x: 0,
  y: -100,
  z: 0,
  heading: 0,
  flap: 0,
  opacity: 0,
};

/** `seconds` is the steady scenery time since the game opened. */
export function dragonPose(seconds: number): DragonPose {
  const since = seconds - DRAGON_FIRST_LAP_S;
  if (since < 0) {
    return HIDDEN;
  }
  const lap = Math.floor(since / DRAGON_PERIOD_S);
  const inLap = since - lap * DRAGON_PERIOD_S;
  if (inLap > DRAGON_LAP_S) {
    return HIDDEN;
  }
  // Every other lap goes the other way round, so it does not always look the same.
  const direction = lap % 2 === 0 ? 1 : -1;
  const progress = inLap / DRAGON_LAP_S;
  const here = pointOnLap(progress, direction);
  const next = pointOnLap(progress + 0.001, direction);
  return {
    visible: true,
    ...here,
    heading: Math.atan2(next.x - here.x, next.z - here.z),
    flap: Math.sin(seconds * FLAP_HZ * Math.PI * 2) * 0.6,
    opacity: Math.min(1, inLap / DRAGON_FADE_S, (DRAGON_LAP_S - inLap) / DRAGON_FADE_S),
  };
}

/** Angle from straight ahead, clockwise from above, in degrees (0 is -Z). */
export function angleFromFront(x: number, z: number): number {
  const degrees = (Math.atan2(x, -z) * 180) / Math.PI;
  return degrees < 0 ? degrees + 360 : degrees;
}

/** Starts and ends behind the player; the circle tilts up toward the front. */
function pointOnLap(progress: number, direction: number): { x: number; y: number; z: number } {
  const angle = Math.PI + direction * progress * Math.PI * 2;
  const towardFront = (1 + Math.cos(angle)) / 2;
  return {
    x: Math.sin(angle) * DRAGON_RADIUS,
    y: LOW_Y + (HIGH_Y - LOW_Y) * towardFront,
    z: -Math.cos(angle) * DRAGON_RADIUS,
  };
}
