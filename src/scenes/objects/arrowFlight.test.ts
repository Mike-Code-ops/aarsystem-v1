import { describe, expect, it } from 'vitest';
import { MAX_FLIGHT_SECONDS, arrowPosition, flightSeconds } from './arrowFlight';

const from = { x: 0.25, y: 1.3, z: 0 };
const to = { x: 2.7, y: 1.6, z: -5 };

describe('flightSeconds', () => {
  it('always lands in under half a second', () => {
    expect(flightSeconds(from, to)).toBeLessThanOrEqual(MAX_FLIGHT_SECONDS);
    expect(flightSeconds(from, { x: 0, y: 3, z: -40 })).toBe(MAX_FLIGHT_SECONDS);
    expect(MAX_FLIGHT_SECONDS).toBeLessThan(0.5);
  });

  it('takes a moment even when very close, so it can be seen', () => {
    expect(flightSeconds(from, from)).toBeGreaterThan(0.1);
  });
});

describe('arrowPosition', () => {
  it('starts at the bow and ends exactly at the target', () => {
    expect(arrowPosition(from, to, 0)).toEqual(from);
    const end = arrowPosition(from, to, 1);
    expect(end.x).toBeCloseTo(to.x);
    expect(end.y).toBeCloseTo(to.y);
    expect(end.z).toBeCloseTo(to.z);
  });

  it('flies a little above the straight line in the middle', () => {
    const middle = arrowPosition(from, to, 0.5);
    expect(middle.y).toBeGreaterThan((from.y + to.y) / 2);
    expect(middle.y - (from.y + to.y) / 2).toBeLessThan(0.5);
  });

  it('keeps moving forward along the way', () => {
    let previous = arrowPosition(from, to, 0).z;
    for (let t = 0.1; t <= 1; t += 0.1) {
      const { z } = arrowPosition(from, to, t);
      expect(z).toBeLessThan(previous);
      previous = z;
    }
  });
});
