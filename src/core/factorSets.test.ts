import { describe, expect, it } from 'vitest';
import { FACTOR_SETS, getFactorSet } from './factorSets';

describe('FACTOR_SETS', () => {
  it('has the three groups in order from easiest to hardest', () => {
    expect(FACTOR_SETS.map((set) => set.id)).toEqual(['2-5-10', '3-4', '6-7-8-9']);
  });

  it('uses unique ids and labels', () => {
    expect(new Set(FACTOR_SETS.map((set) => set.id)).size).toBe(FACTOR_SETS.length);
    expect(new Set(FACTOR_SETS.map((set) => set.label)).size).toBe(FACTOR_SETS.length);
  });

  it('matches each id with its tables', () => {
    for (const set of FACTOR_SETS) {
      expect(set.id).toBe(set.tables.join('-'));
    }
  });

  it('keeps the table of 10 in the first group', () => {
    expect(getFactorSet('2-5-10').tables).toContain(10);
  });
});
