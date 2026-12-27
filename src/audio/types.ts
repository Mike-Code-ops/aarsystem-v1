/** Every sound effect of the game. None of them sounds like an error. */
export type SoundName =
  'shoot' | 'hit' | 'correct' | 'almost' | 'click' | 'hover' | 'transition' | 'whistle';

/** What the scenes use to make sounds; they never touch the Web Audio API themselves. */
export interface SoundEffects {
  play(name: SoundName): void;
}

/** The three volumes the settings button (D6C) will show. */
export type VolumeChannel = 'master' | 'music' | 'effects';

/** Plays nothing; for tests and for when audio is not available. */
export const SILENT: SoundEffects = { play: () => undefined };
