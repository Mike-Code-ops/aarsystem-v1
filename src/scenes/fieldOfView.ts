/** Default vertical field of view, in degrees, when the screen is wide enough. */
export const BASE_VERTICAL_FOV = 60;
/** Upper limit, so very narrow windows do not distort the scene too much. */
export const MAX_VERTICAL_FOV = 100;

// Half the width that must stay visible at the play distance: the outer targets with their
// green glow (x = ±2.7, radius 0.84) and the widest panels, plus a margin.
const PLAY_AREA_HALF_WIDTH = 3.7;
const PLAY_AREA_DISTANCE = 5;

const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;
const toDegrees = (radians: number): number => (radians * 180) / Math.PI;

/**
 * Vertical field of view that keeps the four targets, the panel and the welcome buttons on
 * screen. aspect is width / height; wide screens keep the default, narrow ones widen it.
 */
export function verticalFovFor(aspect: number): number {
  const neededHalfWidth = PLAY_AREA_HALF_WIDTH / PLAY_AREA_DISTANCE;
  const fov = toDegrees(2 * Math.atan(neededHalfWidth / aspect));
  return Math.min(MAX_VERTICAL_FOV, Math.max(BASE_VERTICAL_FOV, fov));
}

/** Half the visible width at the play distance for a given vertical field of view. */
export function visibleHalfWidth(verticalFov: number, aspect: number): number {
  return Math.tan(toRadians(verticalFov) / 2) * aspect * PLAY_AREA_DISTANCE;
}

export const REQUIRED_HALF_WIDTH = PLAY_AREA_HALF_WIDTH;
