/**
 * A big, playful entrance: from nothing it grows past its size, bounces back a little and
 * settles, like the messages of a platform game. `seconds` since it started.
 */
export function bounceScale(seconds: number): number {
  if (seconds <= 0) {
    return 0;
  }
  return 1 - Math.exp(-5 * seconds) * Math.cos(12 * seconds);
}

/** A small wobble (radians) that dies out with the bounce. */
export function bounceTilt(seconds: number): number {
  return seconds <= 0 ? 0 : 0.12 * Math.exp(-4 * seconds) * Math.sin(10 * seconds);
}
