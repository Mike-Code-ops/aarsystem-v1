/**
 * Player settings, like the options menu of any game. Nothing here changes the study
 * conditions (questions, lists, feedback time): those are not configurable.
 */

export type VolumeChannel = 'master' | 'music' | 'effects';
export type Hand = 'right' | 'left';
export type AimSpeed = 'slow' | 'normal' | 'fast';
/** How to shoot in VR: drawing the bow (immersive) or pointing and pulling the trigger. */
export type VrShooting = 'immersive' | 'simple';

export interface Settings {
  /** Volume steps from 0 (silent) to MAX_VOLUME. */
  readonly volume: Readonly<Record<VolumeChannel, number>>;
  readonly muted: Readonly<Record<VolumeChannel, boolean>>;
  /** The VR controller the ray comes from at the start. */
  readonly mainHand: Hand;
  /** How fast the phone joystick moves the reticle. */
  readonly aimSpeed: AimSpeed;
  /** Only used in VR; desktop and phone always shoot the simple way. */
  readonly vrShooting: VrShooting;
  readonly showFps: boolean;
  /** Shows the play time of the session on the results screen (never during the game). */
  readonly showSessionTime: boolean;
}

export const MAX_VOLUME = 10;
export const VOLUME_CHANNELS: readonly VolumeChannel[] = ['master', 'music', 'effects'];
export const HANDS: readonly Hand[] = ['right', 'left'];
export const AIM_SPEEDS: readonly AimSpeed[] = ['slow', 'normal', 'fast'];
export const VR_SHOOTING: readonly VrShooting[] = ['immersive', 'simple'];

/** Screen heights per second the reticle travels with the joystick fully pushed. */
export const AIM_SPEED_VALUES: Readonly<Record<AimSpeed, number>> = {
  slow: 0.8,
  normal: 1.2,
  fast: 1.7,
};

export const DEFAULT_SETTINGS: Settings = {
  volume: { master: 8, music: 8, effects: 8 },
  muted: { master: false, music: false, effects: false },
  mainHand: 'right',
  aimSpeed: 'normal',
  vrShooting: 'immersive',
  showFps: false,
  showSessionTime: false,
};

/**
 * Turns anything read from storage into valid settings: wrong types, unknown values and
 * missing fields fall back to the defaults, and volumes are rounded into 0..MAX_VOLUME.
 */
export function validateSettings(raw: unknown): Settings {
  const source = isRecord(raw) ? raw : {};
  const volume = isRecord(source.volume) ? source.volume : {};
  const muted = isRecord(source.muted) ? source.muted : {};
  return {
    volume: mapChannels((channel) =>
      volumeLevel(volume[channel], DEFAULT_SETTINGS.volume[channel]),
    ),
    muted: mapChannels((channel) =>
      typeof muted[channel] === 'boolean' ? muted[channel] : DEFAULT_SETTINGS.muted[channel],
    ),
    mainHand: oneOf(source.mainHand, HANDS, DEFAULT_SETTINGS.mainHand),
    aimSpeed: oneOf(source.aimSpeed, AIM_SPEEDS, DEFAULT_SETTINGS.aimSpeed),
    vrShooting: oneOf(source.vrShooting, VR_SHOOTING, DEFAULT_SETTINGS.vrShooting),
    showFps: flag(source.showFps, DEFAULT_SETTINGS.showFps),
    showSessionTime: flag(source.showSessionTime, DEFAULT_SETTINGS.showSessionTime),
  };
}

function flag(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

/** The volume a channel plays at, from 0 to 1 (0 when muted). */
export function effectiveVolume(settings: Settings, channel: VolumeChannel): number {
  return settings.muted[channel] ? 0 : settings.volume[channel] / MAX_VOLUME;
}

/** Raises or lowers a volume one step; raising it also unmutes the channel. */
export function stepVolume(settings: Settings, channel: VolumeChannel, delta: number): Settings {
  const level = volumeLevel(settings.volume[channel] + delta, settings.volume[channel]);
  return {
    ...settings,
    volume: { ...settings.volume, [channel]: level },
    muted: { ...settings.muted, [channel]: delta > 0 ? false : settings.muted[channel] },
  };
}

export function toggleMute(settings: Settings, channel: VolumeChannel): Settings {
  return { ...settings, muted: { ...settings.muted, [channel]: !settings.muted[channel] } };
}

function volumeLevel(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(MAX_VOLUME, Math.max(0, Math.round(value)));
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.find((option) => option === value) ?? fallback;
}

function mapChannels<T>(pick: (channel: VolumeChannel) => T): Record<VolumeChannel, T> {
  return { master: pick('master'), music: pick('music'), effects: pick('effects') };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
