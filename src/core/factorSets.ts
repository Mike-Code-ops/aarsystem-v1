export type FactorSetId = '2-5-10' | '3-4' | '6-7-8-9';

export interface FactorSet {
  readonly id: FactorSetId;
  /** Multiplication tables in the set; each exercise uses one of them as a factor. */
  readonly tables: readonly number[];
  /** Difficulty name shown to the child: Fácil, Intermedio or Avanzado. */
  readonly label: string;
  /** The tables in words, shown under the difficulty name. */
  readonly tablesText: string;
}

/** The other factor of every exercise goes from 1 to 10. */
export const OTHER_FACTOR_MIN = 1;
export const OTHER_FACTOR_MAX = 10;

// Ordered from easiest to hardest.
export const FACTOR_SETS: readonly FactorSet[] = [
  { id: '2-5-10', tables: [2, 5, 10], label: 'Fácil', tablesText: 'Tablas del 2, 5 y 10' },
  { id: '3-4', tables: [3, 4], label: 'Intermedio', tablesText: 'Tablas del 3 y 4' },
  {
    id: '6-7-8-9',
    tables: [6, 7, 8, 9],
    label: 'Avanzado',
    tablesText: 'Tablas del 6, 7, 8 y 9',
  },
];

export function getFactorSet(id: FactorSetId): FactorSet {
  const set = FACTOR_SETS.find((candidate) => candidate.id === id);
  if (!set) {
    throw new Error(`Unknown factor set ${id}`);
  }
  return set;
}
