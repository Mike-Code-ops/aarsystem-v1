import type { PerspectiveCamera, Scene } from 'three';
import type { SoundEffects } from '../audio/types';
import type { InputModality } from '../input/modality';
import type { ShootingMode } from '../core/types';
import type { AimInput, VrHands } from '../input/types';
import type { DragonRoute } from './environment/dragonFlight';
import type { SettingsAccess } from '../settings/SettingsStore';

/** What every scene receives: the shared camera and the active input. */
export interface SceneContext {
  readonly camera: PerspectiveCamera;
  readonly input: AimInput;
  /** True on a device with VR while outside it: the game cannot be played there. */
  readonly mustEnterVr: () => boolean;
  readonly sound: SoundEffects;
  /** The player's settings; the settings menu changes them. */
  readonly settings: SettingsAccess;
  /** The input in use right now (it changes when entering or leaving VR). */
  readonly modality: () => InputModality;
  /** How a new session shoots: immersive only in VR with that setting, otherwise simple. */
  readonly shootingMode: () => ShootingMode;
  /** Both VR hands, on devices with VR; the immersive bow uses them. */
  readonly vrHands?: VrHands;
}

export interface AppScene {
  readonly scene: Scene;
  /** Where the dragon flies on this screen: across the front sky or far away (default). */
  readonly dragonRoute?: DragonRoute;
  update(deltaSeconds: number): void;
  /** Releases what the scene owns besides its 3D objects (listeners, subscriptions). */
  dispose(): void;
}

export type SceneFactory = (context: SceneContext) => AppScene;
