import { describe, expect, it } from 'vitest';
import {
  GLINT_OFF,
  GLINT_PERIOD_S,
  GLINT_SECONDS,
  arcLayout,
  floatOffset,
  glintPosition,
} from './titleMotion';

describe('arcLayout', () => {
  const widths = [30, 20, 25, 25, 20, 30];
  const glyphs = arcLayout(widths, 400);

  it('is centered and symmetric', () => {
    expect(glyphs[0].x).toBeCloseTo(-glyphs.at(-1)!.x);
    expect(glyphs[0].y).toBeCloseTo(glyphs.at(-1)!.y);
    expect(glyphs[0].angle).toBeCloseTo(-glyphs.at(-1)!.angle);
  });

  it('keeps the letters in order and bends the ends down a little', () => {
    glyphs.slice(1).forEach((glyph, index) => {
      expect(glyph.x).toBeGreaterThan(glyphs[index].x);
    });
    const middle = Math.min(...glyphs.map((glyph) => glyph.y));
    expect(glyphs[0].y).toBeGreaterThan(middle);
    expect(glyphs[0].y).toBeLessThan(10);
  });

  it('is a gentle arch: the letters at the ends turn less than 20°', () => {
    expect(Math.abs(glyphs[0].angle)).toBeLessThan((20 * Math.PI) / 180);
  });

  it('is straight with a huge radius', () => {
    for (const glyph of arcLayout(widths, 1e9)) {
      expect(glyph.y).toBeCloseTo(0);
    }
  });
});

describe('glintPosition', () => {
  it('passes once every few seconds and is off the rest of the time', () => {
    expect(glintPosition(GLINT_SECONDS + 0.1)).toBe(GLINT_OFF);
    expect(glintPosition(GLINT_PERIOD_S - 0.1)).toBe(GLINT_OFF);
    expect(glintPosition(GLINT_PERIOD_S + GLINT_SECONDS / 2)).toBeCloseTo(0.5);
    expect(GLINT_PERIOD_S).toBeGreaterThanOrEqual(4);
    expect(GLINT_PERIOD_S).toBeLessThanOrEqual(5);
  });

  it('crosses the whole title from left to right', () => {
    expect(glintPosition(0)).toBeLessThan(0);
    expect(glintPosition(GLINT_SECONDS - 0.01)).toBeGreaterThan(1);
    expect(glintPosition(0.6)).toBeGreaterThan(glintPosition(0.3));
  });
});

describe('floatOffset', () => {
  it('floats a few centimeters, slowly', () => {
    for (let s = 0; s < 20; s += 0.25) {
      expect(Math.abs(floatOffset(s))).toBeLessThanOrEqual(0.05);
    }
    expect(Math.abs(floatOffset(0.1) - floatOffset(0))).toBeLessThan(0.01);
  });
});
