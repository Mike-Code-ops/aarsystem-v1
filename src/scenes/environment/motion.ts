/** Pure shading rules of the scenery, kept apart so they can be tested. */

/**
 * Brightness factor for the ground: 1 on flat ground, lighter on crests and darker in
 * valleys, within MIN_SHADE and MAX_SHADE.
 */
export function heightShade(height: number): number {
  const shade = height >= 0 ? 1 + (height / 12) * 0.18 : 1 + height * 0.05;
  return Math.min(MAX_SHADE, Math.max(MIN_SHADE, shade));
}

export const MIN_SHADE = 0.85;
export const MAX_SHADE = 1.18;

const HAZE_NEAR = 110;
const HAZE_FAR = 170;
const HAZE_MIN = 0.25;
const HAZE_MAX = 0.5;

/** How much a far shape blends into the bluish haze (0 to 1), growing with distance. */
export function hazeAmount(distance: number): number {
  const t = Math.min(Math.max((distance - HAZE_NEAR) / (HAZE_FAR - HAZE_NEAR), 0), 1);
  return distance < HAZE_NEAR * 0.8 ? 0 : HAZE_MIN + (HAZE_MAX - HAZE_MIN) * t;
}
