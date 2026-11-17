import type { PerspectiveCamera, Scene } from 'three';
import type { AimInput } from '../input/types';

/** What every scene receives: the shared camera and the active input. */
export interface SceneContext {
  readonly camera: PerspectiveCamera;
  readonly input: AimInput;
}

export interface AppScene {
  readonly scene: Scene;
  update(deltaSeconds: number): void;
  /** Releases what the scene owns besides its 3D objects (listeners, subscriptions). */
  dispose(): void;
}

export type SceneFactory = (context: SceneContext) => AppScene;
