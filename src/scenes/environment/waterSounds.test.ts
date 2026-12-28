import { describe, expect, it } from 'vitest';
import { BIG_WATERFALL_SPOT } from './bigWaterfall';
import { waterSounds } from './index';
import { hiddenParts } from './parts';

describe('waterSounds', () => {
  it('sounds loudest at the big waterfall and softer at the islands', () => {
    const [big, ...islands] = waterSounds(new Set());
    expect(big).toMatchObject({ x: BIG_WATERFALL_SPOT.x, z: BIG_WATERFALL_SPOT.z, loudness: 1 });
    expect(islands).toHaveLength(3);
    islands.forEach((spot) => expect(spot.loudness).toBeLessThan(0.5));
  });

  it('is silent where a waterfall is left out', () => {
    expect(waterSounds(hiddenParts('?ocultar=cascada,islas'))).toHaveLength(1);
  });
});
