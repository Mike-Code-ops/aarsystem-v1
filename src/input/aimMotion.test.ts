import { describe, expect, it } from 'vitest';
import { AIM_SPEED, DEAD_ZONE, SCREEN_LIMIT, moveAim } from './aimMotion';

const CENTER = { x: 0, y: 0 };
const SQUARE = 1;

describe('moveAim', () => {
  it('moves in the direction the joystick points', () => {
    expect(moveAim(CENTER, { x: 1, y: 0 }, 0.1, SQUARE).x).toBeGreaterThan(0);
    expect(moveAim(CENTER, { x: -1, y: 0 }, 0.1, SQUARE).x).toBeLessThan(0);
    expect(moveAim(CENTER, { x: 0, y: 1 }, 0.1, SQUARE).y).toBeGreaterThan(0);
    expect(moveAim(CENTER, { x: 0, y: -1 }, 0.1, SQUARE).y).toBeLessThan(0);
  });

  it('moves AIM_SPEED screen heights per second at full push', () => {
    // A screen height is 2 units in normalized coordinates.
    const moved = moveAim(CENTER, { x: 0, y: 1 }, 0.25, SQUARE);
    expect(moved.y).toBeCloseTo(AIM_SPEED * 2 * 0.25);
    expect(moved.x).toBe(0);
  });

  it('moves faster with more tilt and more time', () => {
    const little = moveAim(CENTER, { x: 0.4, y: 0 }, 0.1, SQUARE).x;
    const full = moveAim(CENTER, { x: 1, y: 0 }, 0.1, SQUARE).x;
    const longer = moveAim(CENTER, { x: 1, y: 0 }, 0.2, SQUARE).x;
    expect(little).toBeGreaterThan(0);
    expect(full).toBeGreaterThan(little);
    expect(longer).toBeCloseTo(full * 2);
  });

  it('keeps the same visual speed on a wide screen', () => {
    const aspect = 2;
    const horizontal = moveAim(CENTER, { x: 1, y: 0 }, 0.1, aspect).x;
    const vertical = moveAim(CENTER, { x: 0, y: 1 }, 0.1, aspect).y;
    // Half the normalized distance across a screen twice as wide is the same in pixels.
    expect(horizontal).toBeCloseTo(vertical / aspect);
  });

  it('does not move inside the dead zone or without time', () => {
    expect(moveAim(CENTER, { x: DEAD_ZONE * 0.9, y: 0 }, 0.1, SQUARE)).toEqual(CENTER);
    expect(moveAim(CENTER, { x: 1, y: 0 }, 0, SQUARE)).toEqual(CENTER);
  });

  it('never leaves the screen', () => {
    let position = CENTER;
    for (let i = 0; i < 100; i++) {
      position = moveAim(position, { x: 1, y: -1 }, 0.1, SQUARE);
    }
    expect(position).toEqual({ x: SCREEN_LIMIT, y: -SCREEN_LIMIT });
    expect(moveAim({ x: 5, y: -5 }, CENTER, 0.1, SQUARE)).toEqual({
      x: SCREEN_LIMIT,
      y: -SCREEN_LIMIT,
    });
  });

  it('treats a tilt longer than 1 as a full push', () => {
    const full = moveAim(CENTER, { x: 1, y: 0 }, 0.1, SQUARE);
    expect(moveAim(CENTER, { x: 3, y: 0 }, 0.1, SQUARE).x).toBeCloseTo(full.x);
  });

  it('moves faster or slower with the speed chosen in the settings', () => {
    const slow = moveAim(CENTER, { x: 0, y: 1 }, 0.1, SQUARE, 0.8);
    const fast = moveAim(CENTER, { x: 0, y: 1 }, 0.1, SQUARE, 1.7);
    expect(slow.y).toBeCloseTo(0.8 * 2 * 0.1);
    expect(fast.y).toBeGreaterThan(slow.y);
  });
});
