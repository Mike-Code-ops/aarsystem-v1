import { describe, expect, it } from 'vitest';
import { appearDelay, targetsReadyAfter } from './questionTiming';
import { POP_SECONDS, popScale } from './ui/motion';

describe('targetsReadyAfter', () => {
  it('waits until the last of the four targets has finished growing', () => {
    const ready = targetsReadyAfter(4);
    expect(ready).toBeCloseTo(appearDelay(3) + POP_SECONDS);
    for (let index = 0; index < 4; index++) {
      expect(popScale(ready + 1e-9, appearDelay(index))).toBeCloseTo(1, 6);
    }
    expect(popScale(ready - 0.05, appearDelay(3))).not.toBe(1);
  });

  it('is short: well under a second', () => {
    expect(targetsReadyAfter(4)).toBeLessThan(1);
  });

  it('still waits for the pop-in with a single target', () => {
    expect(targetsReadyAfter(1)).toBe(POP_SECONDS);
  });
});
