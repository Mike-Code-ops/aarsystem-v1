import { describe, expect, it } from 'vitest';
import { createSeededRandom } from '../core/random';
import {
  BIRD_GAP_S,
  ambienceEnabled,
  birdSong,
  birdSpot,
  birdTimes,
  nextBirdGap,
} from './ambience';

describe('ambienceEnabled', () => {
  it('plays the ambience unless ?ambiente=0', () => {
    expect(ambienceEnabled('')).toBe(true);
    expect(ambienceEnabled('?debug=fps&ambiente=1')).toBe(true);
    expect(ambienceEnabled('?ambiente=0')).toBe(false);
    expect(ambienceEnabled('?debug=fps&ambiente=0&limite=30')).toBe(false);
  });
});

describe('birds', () => {
  it('sing every 4 to 12 seconds, at random', () => {
    const random = createSeededRandom(5);
    const gaps = Array.from({ length: 500 }, () => nextBirdGap(random));
    gaps.forEach((gap) => {
      expect(gap).toBeGreaterThanOrEqual(BIRD_GAP_S.min);
      expect(gap).toBeLessThanOrEqual(BIRD_GAP_S.max);
    });
    expect(Math.min(...gaps)).toBeLessThan(5);
    expect(Math.max(...gaps)).toBeGreaterThan(11);
  });

  it('give the same times with the same seed, and keep the gaps between songs', () => {
    const times = birdTimes(createSeededRandom(9), 0, 600);
    expect(times).toEqual(birdTimes(createSeededRandom(9), 0, 600));
    expect(times.length).toBeGreaterThan(600 / BIRD_GAP_S.max - 1);
    expect(times.length).toBeLessThan(600 / BIRD_GAP_S.min + 1);
    times.forEach((at, index) => {
      const gap = at - (times[index - 1] ?? 0);
      expect(gap).toBeGreaterThanOrEqual(BIRD_GAP_S.min);
      expect(gap).toBeLessThanOrEqual(BIRD_GAP_S.max);
    });
  });

  it('come from different directions, far away and up high', () => {
    const random = createSeededRandom(3);
    const spots = Array.from({ length: 50 }, () => birdSpot(random));
    spots.forEach(({ x, y, z }) => {
      expect(Math.hypot(x, z)).toBeGreaterThanOrEqual(35);
      expect(y).toBeGreaterThan(5);
    });
    const sides = new Set(spots.map(({ x, z }) => `${Math.sign(x)}${Math.sign(z)}`));
    expect(sides.size).toBe(4);
  });

  it('sing short songs of a few chirps, one after another', () => {
    const random = createSeededRandom(12);
    for (let k = 0; k < 50; k++) {
      const song = birdSong(random);
      expect(song.length).toBeGreaterThanOrEqual(2);
      expect(song.length).toBeLessThanOrEqual(5);
      song.forEach((note, index) => {
        expect(note.frequency).toBeGreaterThan(1500);
        expect(note.duration).toBeLessThan(0.2);
        if (index > 0) {
          const previous = song[index - 1];
          expect(note.start).toBeGreaterThan(previous.start + previous.duration);
        }
      });
      const last = song[song.length - 1];
      expect(last.start + last.duration).toBeLessThan(1.5);
    }
  });
});
