import { describe, expect, it } from 'vitest';
import { drawingSize, sameSize } from './canvasSize';

describe('drawingSize', () => {
  it('uses the canvas as laid out on the page', () => {
    expect(drawingSize({ width: 844, height: 390 }, { width: 390, height: 844 })).toEqual({
      width: 844,
      height: 390,
    });
  });

  it('falls back to the window while the canvas has no size', () => {
    expect(drawingSize({ width: 0, height: 0 }, { width: 800, height: 600 })).toEqual({
      width: 800,
      height: 600,
    });
  });
});

describe('sameSize', () => {
  it('notices when a phone turns', () => {
    expect(sameSize({ width: 390, height: 844 }, { width: 844, height: 390 })).toBe(false);
    expect(sameSize({ width: 844, height: 390 }, { width: 844, height: 390 })).toBe(true);
    expect(sameSize(undefined, { width: 1, height: 1 })).toBe(false);
  });
});
