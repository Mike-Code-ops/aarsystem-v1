import { describe, expect, it } from 'vitest';
import {
  BASE_VERTICAL_FOV,
  MAX_VERTICAL_FOV,
  REQUIRED_HALF_WIDTH,
  verticalFovFor,
  visibleHalfWidth,
} from './fieldOfView';

describe('verticalFovFor', () => {
  it('keeps the default on wide screens (desktop and phones in landscape)', () => {
    for (const aspect of [16 / 9, 19.5 / 9, 2.4, 4 / 3]) {
      expect(verticalFovFor(aspect)).toBe(BASE_VERTICAL_FOV);
    }
  });

  it('widens on narrow screens so the whole play area fits', () => {
    for (const aspect of [1, 1.1, 1.2]) {
      const fov = verticalFovFor(aspect);
      expect(fov).toBeGreaterThan(BASE_VERTICAL_FOV);
      expect(visibleHalfWidth(fov, aspect)).toBeCloseTo(REQUIRED_HALF_WIDTH);
    }
  });

  it('always shows the play area on landscape screens', () => {
    for (let aspect = 1; aspect <= 3; aspect += 0.05) {
      const fov = verticalFovFor(aspect);
      expect(visibleHalfWidth(fov, aspect)).toBeGreaterThanOrEqual(REQUIRED_HALF_WIDTH - 1e-9);
    }
  });

  it('never goes above the limit, even in portrait', () => {
    expect(verticalFovFor(0.46)).toBe(MAX_VERTICAL_FOV);
  });
});
