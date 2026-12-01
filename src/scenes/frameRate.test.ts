import { describe, expect, it } from 'vitest';
import { FrameRateCounter } from './frameRate';

function run(counter: FrameRateCounter, fps: number, seconds: number, start = 0): number[] {
  const results: number[] = [];
  const step = 1000 / fps;
  for (let time = start; time <= start + seconds * 1000 + 1e-6; time += step) {
    const value = counter.add(time);
    if (value !== undefined) {
      results.push(value);
    }
  }
  return results;
}

describe('FrameRateCounter', () => {
  it('reports 72 fps for frames every 1/72 s', () => {
    const results = run(new FrameRateCounter(), 72, 2);
    expect(results.length).toBeGreaterThanOrEqual(3);
    results.forEach((fps) => expect(fps).toBeCloseTo(72, 0));
  });

  it('reports lower rates too', () => {
    run(new FrameRateCounter(), 45, 1.5).forEach((fps) => expect(fps).toBeCloseTo(45, 0));
  });

  it('reports once per window, not every frame', () => {
    // 50 fps gives exact 20 ms steps, so the four windows close at 0.5, 1, 1.5 and 2 s.
    expect(run(new FrameRateCounter(500), 50, 2)).toHaveLength(4);
  });

  it('needs a first frame to start measuring', () => {
    const counter = new FrameRateCounter();
    expect(counter.add(1000)).toBeUndefined();
    expect(counter.add(1600)).toBeCloseTo(1000 / 600);
  });
});
