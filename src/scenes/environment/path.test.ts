import { describe, expect, it } from 'vitest';
import { PATH_START, distanceToLine, pathCenterline } from './path';

const END = { x: -51, z: -62 };
const line = pathCenterline(PATH_START, END, 40);

describe('pathCenterline', () => {
  it('starts and ends exactly at the given points', () => {
    expect(line[0].x).toBeCloseTo(PATH_START.x);
    expect(line[0].z).toBeCloseTo(PATH_START.z);
    expect(line.at(-1)!.x).toBeCloseTo(END.x);
    expect(line.at(-1)!.z).toBeCloseTo(END.z);
    expect(line).toHaveLength(41);
  });

  it('bends gently: no step is much longer than the others', () => {
    const steps = line.slice(1).map((p, i) => Math.hypot(p.x - line[i].x, p.z - line[i].z));
    expect(Math.max(...steps) / Math.min(...steps)).toBeLessThan(1.6);
  });

  it('keeps away from the targets and the panel', () => {
    for (const x of [-2.7, -0.9, 0.9, 2.7]) {
      expect(distanceToLine({ x, z: -5 }, line)).toBeGreaterThan(4);
    }
    expect(distanceToLine({ x: 0, z: 0 }, line)).toBeGreaterThan(4);
  });
});

describe('distanceToLine', () => {
  it('is zero on the line and grows away from it', () => {
    const square = [
      { x: 0, z: 0 },
      { x: 10, z: 0 },
    ];
    expect(distanceToLine({ x: 5, z: 0 }, square)).toBe(0);
    expect(distanceToLine({ x: 5, z: 3 }, square)).toBe(3);
    expect(distanceToLine({ x: 13, z: 4 }, square)).toBe(5);
  });
});
