import type { Point3 } from './arrowFlight';

const GRAVITY = 1.6;
const DRAG = 1.6;

/**
 * Position of a confetti piece after `seconds`: thrown with a velocity, slowed by the air and
 * pulled down gently, like paper.
 */
export function confettiPosition(start: Point3, velocity: Point3, seconds: number): Point3 {
  // Distance travelled under linear drag: v * (1 - e^(-k t)) / k.
  const travel = (1 - Math.exp(-DRAG * seconds)) / DRAG;
  return {
    x: start.x + velocity.x * travel,
    y: start.y + velocity.y * travel - 0.5 * GRAVITY * seconds * seconds,
    z: start.z + velocity.z * travel,
  };
}

export const CONFETTI_SECONDS = 1.3;
