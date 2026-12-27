import { describe, expect, it } from 'vitest';
import { bounceScale, bounceTilt } from './bounce';

const samples = (until: number) => Array.from({ length: 200 }, (_, i) => (i / 199) * until);

describe('bounceScale', () => {
  it('starts from nothing', () => {
    expect(bounceScale(0)).toBe(0);
    expect(bounceScale(-1)).toBe(0);
  });

  it('grows past its size, bounces back under it, then settles', () => {
    const values = samples(2).map(bounceScale);
    expect(Math.max(...values)).toBeGreaterThan(1.2);
    const afterPeak = values.slice(values.indexOf(Math.max(...values)));
    expect(Math.min(...afterPeak)).toBeLessThan(1);
    expect(bounceScale(1.5)).toBeCloseTo(1, 2);
  });
});

describe('bounceTilt', () => {
  it('wobbles a little and stops', () => {
    expect(bounceTilt(0)).toBe(0);
    expect(Math.max(...samples(1).map((s) => Math.abs(bounceTilt(s))))).toBeLessThan(0.12);
    expect(Math.abs(bounceTilt(1.5))).toBeLessThan(0.01);
  });
});
