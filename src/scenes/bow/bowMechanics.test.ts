import { describe, expect, it } from 'vitest';
import {
  BOW_AT_REST,
  type BowState,
  MAX_DRAW_METERS,
  MAX_SPEED,
  MIN_DRAW,
  MIN_SPEED,
  STRING_REST_Z,
  canTakeString,
  drawAmount,
  drawVibration,
  launchSpeed,
  stepBow,
} from './bowMechanics';

const AT_STRING = { x: 0, y: 0, z: STRING_REST_Z };
const pulled = (draw: number) => ({ x: 0, y: 0, z: STRING_REST_Z + draw * MAX_DRAW_METERS });
const FAR = { x: 0.6, y: 0.2, z: 0.3 };

describe('drawAmount', () => {
  it('is 0 at rest, grows as the hand moves back and stops at full draw', () => {
    expect(drawAmount(AT_STRING)).toBe(0);
    expect(drawAmount(pulled(0.5))).toBeCloseTo(0.5);
    expect(drawAmount(pulled(2))).toBe(1);
    expect(drawAmount({ x: 0, y: 0, z: -0.3 })).toBe(0);
  });
});

describe('canTakeString', () => {
  it('needs the hand near the string', () => {
    expect(canTakeString(AT_STRING)).toBe(true);
    expect(canTakeString({ x: 0.1, y: -0.05, z: 0.2 })).toBe(true);
    expect(canTakeString(FAR)).toBe(false);
  });
});

describe('launchSpeed and vibration', () => {
  it('give more speed and stronger vibration the more the bow is drawn', () => {
    expect(launchSpeed(0)).toBe(MIN_SPEED);
    expect(launchSpeed(1)).toBe(MAX_SPEED);
    expect(launchSpeed(0.5)).toBeGreaterThan(launchSpeed(0.3));
    expect(drawVibration(1)).toBeGreaterThan(drawVibration(0.2));
    expect(drawVibration(1)).toBeLessThanOrEqual(1);
  });
});

describe('stepBow', () => {
  const run = (frames: [boolean, { x: number; y: number; z: number }][]) => {
    let state: BowState = BOW_AT_REST;
    const events: string[] = [];
    for (const [pressed, hand] of frames) {
      const step = stepBow(state, pressed, hand);
      state = step.state;
      if (step.event) events.push(step.event);
    }
    return { state, events };
  };

  it('takes the string, follows the pull and fires on release', () => {
    const { state, events } = run([
      [true, AT_STRING],
      [true, pulled(0.4)],
      [true, pulled(0.9)],
      [false, pulled(0.9)],
    ]);
    expect(events).toEqual(['take', 'fire']);
    expect(state).toEqual(BOW_AT_REST);
  });

  it('does not fire when released before the minimum draw', () => {
    const { events } = run([
      [true, AT_STRING],
      [true, pulled(MIN_DRAW * 0.6)],
      [false, pulled(MIN_DRAW * 0.6)],
    ]);
    expect(events).toEqual(['take', 'cancel']);
  });

  it('fires right at the minimum draw', () => {
    const justEnough = pulled(MIN_DRAW + 1e-9);
    const { events } = run([
      [true, AT_STRING],
      [true, justEnough],
      [false, justEnough],
    ]);
    expect(events).toEqual(['take', 'fire']);
  });

  it('ignores a press far from the string until the trigger is released', () => {
    const { events } = run([
      [true, FAR],
      [true, AT_STRING],
      [true, pulled(0.8)],
      [false, pulled(0.8)],
    ]);
    expect(events).toEqual([]);
  });

  it('keeps the draw of the last frame before the release', () => {
    const step = stepBow({ phase: 'drawing', draw: 0.7 }, false, AT_STRING);
    expect(step.event).toBe('fire');
  });
});
