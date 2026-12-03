import { describe, expect, it } from 'vitest';
import {
  MAX_CLOCK_STEP,
  steadyClock,
  MAX_CLOUD_DRIFT_RAD,
  MAX_SHADE,
  MIN_SHADE,
  cloudDrift,
  hazeAmount,
  heightShade,
} from './motion';

describe('cloudDrift', () => {
  it('starts in place and never turns the clouds more than its limit', () => {
    expect(cloudDrift(0)).toBe(0);
    for (let s = 0; s < 1000; s += 7) {
      expect(Math.abs(cloudDrift(s))).toBeLessThanOrEqual(MAX_CLOUD_DRIFT_RAD);
    }
  });

  it('stays well inside the 30° clear sky ahead of the player', () => {
    expect((MAX_CLOUD_DRIFT_RAD * 180) / Math.PI).toBeLessThan(10);
  });

  it('moves slowly: under 0.5 m/s for a cloud 100 m away', () => {
    let fastest = 0;
    for (let s = 0; s < 500; s += 1) {
      fastest = Math.max(fastest, Math.abs(cloudDrift(s + 1) - cloudDrift(s)) * 100);
    }
    expect(fastest).toBeGreaterThan(0);
    expect(fastest).toBeLessThan(0.5);
  });
});

describe('heightShade', () => {
  it('keeps flat ground as it is', () => {
    expect(heightShade(0)).toBe(1);
  });

  it('lightens crests and darkens valleys, more the higher or lower', () => {
    expect(heightShade(4)).toBeGreaterThan(1);
    expect(heightShade(10)).toBeGreaterThan(heightShade(4));
    expect(heightShade(-1)).toBeLessThan(1);
    expect(heightShade(-2.5)).toBeLessThan(heightShade(-1));
  });

  it('stays within its limits', () => {
    for (let h = -20; h <= 40; h += 0.5) {
      expect(heightShade(h)).toBeGreaterThanOrEqual(MIN_SHADE);
      expect(heightShade(h)).toBeLessThanOrEqual(MAX_SHADE);
    }
  });
});

describe('hazeAmount', () => {
  it('leaves nearby shapes clear', () => {
    expect(hazeAmount(20)).toBe(0);
    expect(hazeAmount(60)).toBe(0);
  });

  it('turns the far mountains bluish, more the farther they are', () => {
    expect(hazeAmount(125)).toBeGreaterThan(0.2);
    expect(hazeAmount(160)).toBeGreaterThan(hazeAmount(125));
    expect(hazeAmount(500)).toBeLessThanOrEqual(0.5);
  });
});

describe('steadyClock', () => {
  it('follows the frame time', () => {
    const clock = steadyClock();
    expect(clock(100)).toBe(0);
    expect(clock(100.05)).toBeCloseTo(0.05);
    expect(clock(100.1)).toBeCloseTo(0.1);
  });

  it('never goes back and never jumps when the frame clock does', () => {
    const clock = steadyClock();
    clock(500);
    clock(500.05);
    expect(clock(3)).toBeCloseTo(0.05);
    expect(clock(3.05)).toBeCloseTo(0.1);
    expect(clock(9000)).toBeCloseTo(0.1 + MAX_CLOCK_STEP);
  });
});
