import type { RandomFn } from '../core/types';
import { tone, trill } from './synth';

/** Where a waterfall sounds from, in meters, and how loud it is (1 is the big one). */
export interface WaterSpot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly loudness: number;
}

/** A point and two directions, as the camera sees the world. */
export interface ListenerPose {
  readonly position: { x: number; y: number; z: number };
  readonly forward: { x: number; y: number; z: number };
  readonly up: { x: number; y: number; z: number };
}

/** Seconds between two birds: never fewer than 4, never more than 12. */
export const BIRD_GAP_S = { min: 4, max: 12 } as const;
const WATER_SECONDS = 3;
const WATER_VOLUME = 0.5;
const BIRD_VOLUME = 0.05;
/** Distance at which a sound starts to fade, in meters. */
const FADE_FROM = 40;

/** `?ambiente=0` silences the water and the birds, to test. */
export function ambienceEnabled(search: string): boolean {
  return new URLSearchParams(search).get('ambiente') !== '0';
}

export function nextBirdGap(random: RandomFn): number {
  return BIRD_GAP_S.min + random() * (BIRD_GAP_S.max - BIRD_GAP_S.min);
}

/** Every second a bird sings, from `from` to `until`. */
export function birdTimes(random: RandomFn, from: number, until: number): number[] {
  const times: number[] = [];
  for (let at = from + nextBirdGap(random); at < until; at += nextBirdGap(random)) {
    times.push(at);
  }
  return times;
}

/** Somewhere far and up in the trees, all around the player. */
export function birdSpot(random: RandomFn): { x: number; y: number; z: number } {
  const angle = random() * Math.PI * 2;
  const distance = 35 + random() * 35;
  return { x: Math.sin(angle) * distance, y: 8 + random() * 16, z: -Math.cos(angle) * distance };
}

export interface BirdNote {
  readonly start: number;
  readonly duration: number;
  readonly frequency: number;
  readonly endFrequency: number;
  /** A warbling note instead of a sweep. */
  readonly trill: boolean;
}

/** A short song: two to five quick chirps, rising or falling, sometimes a warble. */
export function birdSong(random: RandomFn): BirdNote[] {
  const count = 2 + Math.floor(random() * 4);
  const base = 2300 + random() * 1600;
  const rising = random() < 0.5;
  let start = 0;
  return Array.from({ length: count }, () => {
    const duration = 0.06 + random() * 0.09;
    const frequency = base * (0.9 + random() * 0.25);
    const note = {
      start,
      duration,
      frequency,
      endFrequency: frequency * (rising ? 1.3 : 0.75),
      trill: random() < 0.25,
    };
    start += duration + 0.03 + random() * 0.08;
    return note;
  });
}

/**
 * Sounds of the world, under the music: water running at the waterfalls, from where each one
 * is, and birds now and then from far away. Everything goes to `output` (the music channel,
 * so its volume and silence apply).
 */
export class Ambience {
  constructor(
    private readonly context: AudioContext,
    private readonly output: AudioNode,
    private readonly random: RandomFn = Math.random,
  ) {}

  start(waters: readonly WaterSpot[]): void {
    this.startWater(waters);
    this.scheduleBird();
  }

  /** Call every frame: positional sounds are heard from where the head is. */
  moveListener({ position, forward, up }: ListenerPose): void {
    const listener = this.context.listener;
    if (listener.positionX) {
      listener.positionX.value = position.x;
      listener.positionY.value = position.y;
      listener.positionZ.value = position.z;
      listener.forwardX.value = forward.x;
      listener.forwardY.value = forward.y;
      listener.forwardZ.value = forward.z;
      listener.upX.value = up.x;
      listener.upY.value = up.y;
      listener.upZ.value = up.z;
    } else {
      // Older browsers (Safari before 14.1) only have the old methods.
      listener.setPosition(position.x, position.y, position.z);
      listener.setOrientation(forward.x, forward.y, forward.z, up.x, up.y, up.z);
    }
  }

  /** Running water: filtered noise that swells slowly, one stream for every waterfall. */
  private startWater(waters: readonly WaterSpot[]): void {
    const { context } = this;
    const source = context.createBufferSource();
    source.buffer = waterNoise(context);
    source.loop = true;
    const rumble = context.createBiquadFilter();
    rumble.type = 'lowpass';
    rumble.frequency.value = 420;
    const hiss = context.createBiquadFilter();
    hiss.type = 'bandpass';
    hiss.frequency.value = 1100;
    hiss.Q.value = 0.6;
    const hissLevel = context.createGain();
    hissLevel.gain.value = 0.35;
    // A slow swell on the hiss, so it never sounds like a machine.
    const swell = context.createOscillator();
    swell.frequency.value = 0.09;
    const swellDepth = context.createGain();
    swellDepth.gain.value = 0.12;
    swell.connect(swellDepth).connect(hissLevel.gain);
    const water = context.createGain();
    water.gain.value = WATER_VOLUME;
    source.connect(rumble).connect(water);
    source.connect(hiss).connect(hissLevel).connect(water);
    waters.forEach((spot) => {
      const level = context.createGain();
      level.gain.value = spot.loudness;
      water.connect(level).connect(this.panner(spot, spot.loudness >= 1));
    });
    source.start();
    swell.start();
  }

  private scheduleBird(): void {
    setTimeout(
      () => {
        // Hidden tab or headset off: the context is suspended, so no song piles up.
        if (this.context.state === 'running') {
          this.sing();
        }
        this.scheduleBird();
      },
      nextBirdGap(this.random) * 1000,
    );
  }

  private sing(): void {
    const panner = this.panner(birdSpot(this.random), true);
    const start = this.context.currentTime + 0.05;
    let end = start;
    for (const note of birdSong(this.random)) {
      const at = start + note.start;
      if (note.trill) {
        trill(this.context, panner, {
          frequency: note.frequency,
          trillHz: 28,
          trillDepth: note.frequency * 0.06,
          start: at,
          duration: note.duration + 0.05,
          volume: BIRD_VOLUME * 0.7,
        });
      } else {
        tone(this.context, panner, {
          frequency: note.frequency,
          endFrequency: note.endFrequency,
          start: at,
          duration: note.duration,
          volume: BIRD_VOLUME,
          attack: 0.008,
        });
      }
      end = at + note.duration + 0.1;
    }
    setTimeout(() => panner.disconnect(), (end - this.context.currentTime + 0.5) * 1000);
  }

  /** A sound placed in the world; the main ones use the finer (HRTF) panning. */
  private panner(spot: { x: number; y: number; z: number }, fine: boolean): PannerNode {
    const panner = this.context.createPanner();
    panner.panningModel = fine ? 'HRTF' : 'equalpower';
    panner.distanceModel = 'inverse';
    panner.refDistance = FADE_FROM;
    panner.rolloffFactor = 1;
    if (panner.positionX) {
      panner.positionX.value = spot.x;
      panner.positionY.value = spot.y;
      panner.positionZ.value = spot.z;
    } else {
      panner.setPosition(spot.x, spot.y, spot.z);
    }
    panner.connect(this.output);
    return panner;
  }
}

/** A few seconds of noise for the water, long enough that no loop can be heard. */
function waterNoise(context: AudioContext): AudioBuffer {
  const length = context.sampleRate * WATER_SECONDS;
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}
