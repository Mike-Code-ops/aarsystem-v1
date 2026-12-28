import { describe, expect, it } from 'vitest';
import { EYE_HEIGHT } from '../viewport';
import {
  DRAGON_FADE_S,
  DRAGON_FIRST_LAP_S,
  DRAGON_LAP_S,
  DRAGON_PERIOD_S,
  angleFromFront,
  dragonPose,
} from './dragonFlight';
import { MOUNTAINS_MAX_DISTANCE, MOUNTAINS_MAX_TOP } from './mountains';
import { BIG_WATERFALL_SPOT, CLIFF_HEIGHT } from './bigWaterfall';
import { FRONT_ISLANDS, ISLANDS } from './islands';
import { CASTLE_POSITION } from './layout';
import { PORTAL_HEIGHT, PORTAL_POSITION } from './stairs';
import { STATUE_HEIGHT, STATUE_SPOTS } from './statues';
import { terrainHeight } from './terrain';
import { TOWER_HEIGHT, TOWER_POSITION, createTower } from './tower';
import { createSeededRandom } from '../../core/random';
import { ENVIRONMENT_SEED } from './index';
import { createMountains } from './mountains';

// The top of the highest panel in the game ("Pregunta 1 de 10" and "Pausa"), 5 m ahead.
const PANEL_TOP = 4.1;
const PANEL_DISTANCE = 5;
const toDegrees = (radians: number): number => (radians * 180) / Math.PI;

const visibleTimes = (until = 600): number[] => {
  const times: number[] = [];
  for (let s = 0; s < until; s += 0.25) {
    if (dragonPose(s).visible) {
      times.push(s);
    }
  }
  return times;
};

/** Each lap as [first visible second, last visible second]. */
const laps = (until = 600): [number, number][] => {
  const found: [number, number][] = [];
  for (let s = 0.05; s < until; s += 0.05) {
    const now = dragonPose(s).visible;
    if (now && !dragonPose(s - 0.05).visible) {
      found.push([s, s]);
    }
    if (now) {
      found[found.length - 1][1] = s;
    }
  }
  return found;
};

describe('dragonPose', () => {
  it('first shows up 20 seconds after the page opens', () => {
    for (let s = 0; s < DRAGON_FIRST_LAP_S; s += 0.5) {
      expect(dragonPose(s).visible).toBe(false);
    }
    expect(laps()[0][0]).toBeCloseTo(DRAGON_FIRST_LAP_S, 1);
  });

  it('flies one lap of about 40 s, then is gone 50 to 60 s, and again', () => {
    // The last lap may be cut off by the end of the sampled time.
    const found = laps().slice(0, -1);
    expect(found.length).toBeGreaterThan(4);
    found.forEach(([start, end], index) => {
      expect(end - start).toBeCloseTo(DRAGON_LAP_S, 0);
      const next = found[index + 1];
      if (next) {
        expect(next[0] - end).toBeGreaterThanOrEqual(50);
        expect(next[0] - end).toBeLessThanOrEqual(60);
      }
    });
  });

  it('goes exactly once around the player in each lap', () => {
    let turned = 0;
    const start = DRAGON_FIRST_LAP_S;
    for (let s = start; s < start + DRAGON_LAP_S; s += 0.1) {
      const a = dragonPose(s);
      const b = dragonPose(Math.min(s + 0.1, start + DRAGON_LAP_S));
      const step = angleFromFront(b.x, b.z) - angleFromFront(a.x, a.z);
      turned += ((step + 540) % 360) - 180;
    }
    expect(Math.abs(turned)).toBeCloseTo(360, 0);
  });

  it('flies farther than the mountains and higher than their peaks', () => {
    for (const s of visibleTimes()) {
      const { x, y, z } = dragonPose(s);
      expect(Math.hypot(x, z)).toBeGreaterThan(MOUNTAINS_MAX_DISTANCE + 10);
      expect(y).toBeGreaterThan(MOUNTAINS_MAX_TOP + 10);
    }
  });

  it('in front, always passes above the panels and the targets as the player sees them', () => {
    const panelTop = toDegrees(Math.atan2(PANEL_TOP - EYE_HEIGHT, PANEL_DISTANCE));
    for (const s of visibleTimes()) {
      const { x, y, z } = dragonPose(s);
      const angle = angleFromFront(x, z);
      if (angle < 60 || angle > 300) {
        const elevation = toDegrees(Math.atan2(y - EYE_HEIGHT, Math.hypot(x, z)));
        expect(elevation).toBeGreaterThan(panelTop + 2);
      }
    }
  });

  it('fades in and out behind the player, never popping into view', () => {
    const [start, end] = [DRAGON_FIRST_LAP_S, DRAGON_FIRST_LAP_S + DRAGON_LAP_S];
    for (const s of [start, end]) {
      const { x, z, opacity } = dragonPose(s);
      expect(opacity).toBeLessThan(0.05);
      expect(angleFromFront(x, z)).toBeGreaterThan(150);
      expect(angleFromFront(x, z)).toBeLessThan(210);
    }
    expect(dragonPose(start + DRAGON_FADE_S / 2).opacity).toBeCloseTo(0.5, 1);
    expect(dragonPose(start + DRAGON_LAP_S / 2).opacity).toBe(1);
  });

  it('moves smoothly, without jumps, and faces where it flies', () => {
    const start = DRAGON_FIRST_LAP_S + 1;
    for (let s = start; s < start + DRAGON_LAP_S - 2; s += 0.1) {
      const a = dragonPose(s);
      const b = dragonPose(s + 0.1);
      expect(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)).toBeLessThan(5);
      const heading = Math.atan2(b.x - a.x, b.z - a.z);
      expect(Math.abs(Math.sin(heading - a.heading))).toBeLessThan(0.05);
    }
  });

  it('flies the other way round on the next lap', () => {
    const first = dragonPose(DRAGON_FIRST_LAP_S + 5);
    const second = dragonPose(DRAGON_FIRST_LAP_S + DRAGON_PERIOD_S + 5);
    expect(Math.sign(first.x)).not.toBe(Math.sign(second.x));
  });

  it('stays far from and above every landmark of the scenery, islands and tower too', () => {
    // Each landmark as a column: where it stands, how far it spreads and how high it reaches.
    // The tower stands on the foot of a mountain, higher than the ground there.
    const towerFoot = createTower(createMountains(createSeededRandom(ENVIRONMENT_SEED))).position.y;
    const onGround = (spot: { x: number; z: number }, radius: number, top: number) => ({
      spot,
      radius,
      top: terrainHeight(spot.x, spot.z) + top,
    });
    const landmarks = [
      ...STATUE_SPOTS.map((spot) => onGround(spot, 12, STATUE_HEIGHT)),
      onGround(CASTLE_POSITION, 22, 30),
      onGround(PORTAL_POSITION, 6, PORTAL_HEIGHT),
      onGround(BIG_WATERFALL_SPOT, 31, CLIFF_HEIGHT),
      { spot: TOWER_POSITION, radius: 6, top: towerFoot + TOWER_HEIGHT },
      // Floating islands: their top is the grass with its trees, about 7 m over the center.
      ...[...ISLANDS, ...FRONT_ISLANDS].map(({ position, radius }) => ({
        spot: { x: position.x, z: position.z },
        radius,
        top: position.y + 7,
      })),
    ];
    for (const s of visibleTimes()) {
      const { x, y, z } = dragonPose(s);
      for (const { spot, radius, top } of landmarks) {
        const far = Math.hypot(x - spot.x, z - spot.z) > radius + 20;
        const above = y > top + 20;
        expect(far && above).toBe(true);
      }
    }
  });
});
