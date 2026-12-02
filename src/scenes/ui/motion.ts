/** Small pure easing helpers for the interface animations, kept apart so they can be tested. */

/** Moves value towards target, quickly at first and then gently (frame-rate independent). */
export function approach(
  value: number,
  target: number,
  rate: number,
  deltaSeconds: number,
): number {
  return target + (value - target) * Math.exp(-rate * deltaSeconds);
}

/** Ease-out with a small overshoot, for things that pop into place. 0 → 0 and 1 → 1. */
export function easeOutBack(t: number): number {
  const c1 = 1.4;
  const c3 = c1 + 1;
  const x = Math.min(Math.max(t, 0), 1) - 1;
  return 1 + c3 * x * x * x + c1 * x * x;
}

export const POP_SECONDS = 0.35;
const POP_START = 0.6;

/** Scale of something that grows into place after a delay: 0.6 → a little over 1 → 1. */
export function popScale(elapsed: number, delay = 0, duration = POP_SECONDS): number {
  const t = (elapsed - delay) / duration;
  if (t <= 0) {
    return POP_START;
  }
  return t >= 1 ? 1 : POP_START + (1 - POP_START) * easeOutBack(t);
}

/** A quick happy jump of a target: 0 at rest, a peak, and back to 0 in `duration`. */
export function bounce(elapsed: number, duration = 0.6): number {
  if (elapsed <= 0 || elapsed >= duration) {
    return 0;
  }
  const t = elapsed / duration;
  return Math.sin(t * Math.PI) * (1 - t) * 0.6;
}

export const FADE_OUT_SECONDS = 0.18;
export const FADE_IN_SECONDS = 0.28;

/**
 * Cover of the screen fade between scenes: rises to 1 while fading out, the scene changes,
 * then drops back to 0 while fading in.
 */
export function fadeLevel(phase: 'out' | 'in', elapsed: number): number {
  const t = phase === 'out' ? elapsed / FADE_OUT_SECONDS : 1 - elapsed / FADE_IN_SECONDS;
  return Math.min(Math.max(t, 0), 1);
}
