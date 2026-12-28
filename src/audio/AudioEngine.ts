import { Ambience, type ListenerPose, type WaterSpot } from './ambience';
import { playEffect } from './effects';
import { MusicPlayer } from './MusicPlayer';
import { createNoiseBuffer } from './synth';
import type { SoundEffects, SoundName, VolumeChannel } from './types';

const DEFAULT_VOLUMES: Record<VolumeChannel, number> = { master: 0.8, music: 0.8, effects: 0.8 };
// Mix of each channel at full volume: the music stays well under the effects.
const CHANNEL_MIX: Record<VolumeChannel, number> = { master: 1, music: 0.28, effects: 0.75 };
const UNLOCK_EVENTS = ['pointerdown', 'touchend', 'keydown'] as const;

interface Channels {
  readonly context: AudioContext;
  readonly gains: Record<VolumeChannel, GainNode>;
  readonly noise: AudioBuffer;
  readonly ambience?: Ambience;
}

/** The sounds of the world: where its waterfalls are; without it, no ambience (`?ambiente=0`). */
export interface AudioOptions {
  readonly ambience?: { readonly waters: readonly WaterSpot[] };
}

/**
 * All the game's sound: music, effects and the sounds of the world made with the Web Audio
 * API, each with its own volume under a general one. Browsers only allow sound
 * after a gesture, so it starts on the first touch, click or key, or when entering VR.
 */
export class AudioEngine implements SoundEffects {
  private readonly volumes = { ...DEFAULT_VOLUMES };
  private channels?: Channels;

  constructor(private readonly options: AudioOptions = {}) {}

  /** Listens for the first gesture of the user and starts the sound then. */
  startOnFirstGesture(): void {
    const unlock = () => {
      this.start();
      if (this.channels?.context.state === 'running') {
        UNLOCK_EVENTS.forEach((type) => window.removeEventListener(type, unlock, true));
      }
    };
    // Capture phase, so controls that stop the event (the joystick) still unlock the sound.
    UNLOCK_EVENTS.forEach((type) => window.addEventListener(type, unlock, true));
    document.addEventListener('visibilitychange', this.handleVisibility);
  }

  /** Must run inside a user gesture (or when entering VR, which also comes from one). */
  start(): void {
    if (!this.channels) {
      const context = new AudioContext();
      const master = context.createGain();
      master.connect(context.destination);
      const music = context.createGain();
      const effects = context.createGain();
      music.connect(master);
      effects.connect(master);
      // The ambience goes with the music: its volume and its silence apply to both.
      const ambience = this.options.ambience ? new Ambience(context, music) : undefined;
      ambience?.start(this.options.ambience?.waters ?? []);
      this.channels = {
        context,
        gains: { master, music, effects },
        noise: createNoiseBuffer(context),
        ambience,
      };
      (Object.keys(this.volumes) as VolumeChannel[]).forEach((channel) =>
        this.applyVolume(channel),
      );
      new MusicPlayer(context, music).start();
    }
    if (this.channels.context.state === 'suspended') {
      void this.channels.context.resume();
    }
  }

  play(name: SoundName): void {
    const channels = this.channels;
    if (channels?.context.state === 'running') {
      playEffect(name, channels.context, channels.gains.effects, channels.noise);
    }
  }

  /** Call every frame with the camera: the water and the birds are heard from the head. */
  moveListener(pose: ListenerPose): void {
    this.channels?.ambience?.moveListener(pose);
  }

  getVolume(channel: VolumeChannel): number {
    return this.volumes[channel];
  }

  /** 0 is silent and 1 is full volume. */
  setVolume(channel: VolumeChannel, value: number): void {
    this.volumes[channel] = Math.min(Math.max(value, 0), 1);
    this.applyVolume(channel);
  }

  private applyVolume(channel: VolumeChannel): void {
    this.channels?.gains[channel].gain.setValueAtTime(
      this.volumes[channel] * CHANNEL_MIX[channel],
      this.channels.context.currentTime,
    );
  }

  // Quiet while the tab is hidden or the headset is off.
  private readonly handleVisibility = (): void => {
    const context = this.channels?.context;
    if (!context) {
      return;
    }
    void (document.hidden ? context.suspend() : context.resume());
  };
}
