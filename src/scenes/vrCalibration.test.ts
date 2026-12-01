import { describe, expect, it } from 'vitest';
import { playerOffsetFor } from './vrCalibration';

const EYE = 1.6;

describe('playerOffsetFor', () => {
  it('raises the player for a standing child', () => {
    const offset = playerOffsetFor({ x: 0, y: 1.2, z: 0 }, EYE);
    expect(offset.y).toBeCloseTo(0.4);
  });

  it('raises the player more for a seated child', () => {
    expect(playerOffsetFor({ x: 0, y: 0.9, z: 0 }, EYE).y).toBeCloseTo(0.7);
  });

  it('lowers the player for someone taller than the design height', () => {
    expect(playerOffsetFor({ x: 0, y: 1.75, z: 0 }, EYE).y).toBeCloseTo(-0.15);
  });

  it('centres the head over the origin, so the play area is straight ahead', () => {
    const offset = playerOffsetFor({ x: 0.3, y: 1.2, z: -0.2 }, EYE);
    expect(offset.x).toBeCloseTo(-0.3);
    expect(offset.z).toBeCloseTo(0.2);
  });

  it('puts the head exactly at the design eye height once applied', () => {
    const head = { x: 0.1, y: 1.05, z: 0.4 };
    const offset = playerOffsetFor(head, EYE);
    expect(head.x + offset.x).toBeCloseTo(0);
    expect(head.y + offset.y).toBeCloseTo(EYE);
    expect(head.z + offset.z).toBeCloseTo(0);
  });
});
