/** Pure layout and timing of the welcome title, kept apart so they can be tested. */

export interface ArcGlyph {
  /** Horizontal offset of the letter's center from the middle of the arc. */
  readonly x: number;
  /** How far the letter sits below the top of the arc. */
  readonly y: number;
  /** Turn of the letter, in radians, so it follows the arc. */
  readonly angle: number;
}

/**
 * Places letters of the given widths side by side along the top of a circle of `radius`,
 * centered: a gentle arch that still reads as a straight line of text.
 */
export function arcLayout(widths: readonly number[], radius: number): ArcGlyph[] {
  const total = widths.reduce((sum, width) => sum + width, 0);
  let before = 0;
  return widths.map((width) => {
    const angle = (before + width / 2 - total / 2) / radius;
    before += width;
    return { x: radius * Math.sin(angle), y: radius * (1 - Math.cos(angle)), angle };
  });
}

export const GLINT_PERIOD_S = 4.5;
export const GLINT_SECONDS = 1.2;
/** Where the glint is when it is not passing: off the title. */
export const GLINT_OFF = -1;

/**
 * Position of the golden glint across the title (0 left edge, 1 right edge). It passes once
 * every GLINT_PERIOD_S seconds and is off the rest of the time, so nothing blinks constantly.
 */
export function glintPosition(seconds: number): number {
  const inPeriod = ((seconds % GLINT_PERIOD_S) + GLINT_PERIOD_S) % GLINT_PERIOD_S;
  if (inPeriod > GLINT_SECONDS) {
    return GLINT_OFF;
  }
  // Starts and ends a little outside the title, so it enters and leaves smoothly.
  return -0.2 + (inPeriod / GLINT_SECONDS) * 1.4;
}

const FLOAT_HEIGHT = 0.05;
const FLOAT_PERIOD_S = 6;

/** Slow up-and-down float of the title, in meters. */
export function floatOffset(seconds: number): number {
  return Math.sin((seconds / FLOAT_PERIOD_S) * Math.PI * 2) * FLOAT_HEIGHT;
}
