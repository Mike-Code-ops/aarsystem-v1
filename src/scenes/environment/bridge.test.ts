import { describe, expect, it } from 'vitest';
import { BRIDGE_ENDS } from './bridge';
import { terrainHeight } from './terrain';

describe('bridge', () => {
  it('joins two terraces at the same height over lower ground', () => {
    const [from, to] = BRIDGE_ENDS;
    const ends = [terrainHeight(from.x, from.z), terrainHeight(to.x, to.z)];
    expect(Math.abs(ends[0] - ends[1])).toBeLessThan(0.3);
    let lowest = Infinity;
    for (let t = 0.2; t <= 0.8; t += 0.05) {
      lowest = Math.min(
        lowest,
        terrainHeight(from.x + (to.x - from.x) * t, from.z + (to.z - from.z) * t),
      );
    }
    expect(lowest).toBeLessThanOrEqual(Math.min(...ends) - 3);
  });
});
