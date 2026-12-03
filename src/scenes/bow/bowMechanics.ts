import type { Point3 } from '../objects/arrowFlight';

/**
 * Drawing the bow, as pure rules. Positions are in the bow's own space: the grip is the
 * origin, the arrow points to -Z and the string rests behind the grip, towards the archer.
 */

/** Where the string rests, behind the grip. */
export const STRING_REST_Z = 0.12;
/** How far back the string goes at full draw (sized for children's arms). */
export const MAX_DRAW_METERS = 0.42;
/** Below this the arrow is not shot: it goes back to its place. */
export const MIN_DRAW = 0.25;
/** How close the drawing hand must be to the string to take it. */
export const GRAB_RADIUS = 0.2;
export const MIN_SPEED = 8;
export const MAX_SPEED = 18;

/** 0 with the string at rest, 1 at full draw; only pulling straight back counts. */
export function drawAmount(hand: Point3): number {
  return Math.min(Math.max((hand.z - STRING_REST_Z) / MAX_DRAW_METERS, 0), 1);
}

export function canTakeString(hand: Point3): boolean {
  return Math.hypot(hand.x, hand.y, hand.z - STRING_REST_Z) <= GRAB_RADIUS;
}

/** Arrow speed in m/s: the more the bow is drawn, the faster and flatter it flies. */
export function launchSpeed(draw: number): number {
  return MIN_SPEED + (MAX_SPEED - MIN_SPEED) * Math.min(Math.max(draw, 0), 1);
}

/** Vibration while drawing, from 0 to 1: stronger the more it is drawn. */
export function drawVibration(draw: number): number {
  return 0.08 + 0.5 * Math.min(Math.max(draw, 0), 1);
}

export const RELEASE_VIBRATION = 0.8;

export type BowPhase = 'idle' | 'drawing' | 'blocked';

export interface BowState {
  readonly phase: BowPhase;
  readonly draw: number;
}

export type BowEvent = 'take' | 'fire' | 'cancel';

export const BOW_AT_REST: BowState = { phase: 'idle', draw: 0 };

/**
 * One frame of the drawing hand. Pressing the trigger (or pinching) near the string takes
 * it; pressing far away does nothing until released. While held, the draw follows the hand;
 * on release the arrow fires if it was drawn enough, otherwise it goes back.
 */
export function stepBow(
  state: BowState,
  pressed: boolean,
  hand: Point3,
): { state: BowState; event?: BowEvent } {
  switch (state.phase) {
    case 'idle':
      if (!pressed) {
        return { state };
      }
      return canTakeString(hand)
        ? { state: { phase: 'drawing', draw: drawAmount(hand) }, event: 'take' }
        : { state: { phase: 'blocked', draw: 0 } };
    case 'blocked':
      return { state: pressed ? state : BOW_AT_REST };
    case 'drawing':
      if (pressed) {
        return { state: { phase: 'drawing', draw: drawAmount(hand) } };
      }
      return { state: BOW_AT_REST, event: state.draw >= MIN_DRAW ? 'fire' : 'cancel' };
  }
}
