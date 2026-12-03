import type { Camera, Object3D, Raycaster } from 'three';

/**
 * Aim-and-shoot input shared by every device. Mouse implements it now; touch (D5) and XR
 * controllers (D6) will implement it too, so scenes never depend on a specific device.
 */
export interface AimInput {
  /** Points the raycaster where the player is aiming. Returns false while there is no aim. */
  aim(raycaster: Raycaster, camera: Camera): boolean;
  /** Registers a listener for each shot. Returns a function that removes it. */
  onShoot(listener: () => void): () => void;
  /** Ignores shots until the trigger that is held right now, if any, is released. */
  waitForRelease(): void;
  dispose(): void;
}

/** One VR hand: its controller in the scene, its trigger (or pinch) and its vibration. */
export interface VrHand {
  /** Follows the controller; things held in this hand (the bow) hang from it. */
  readonly space: Object3D;
  readonly pressed: boolean;
  /** Vibrates from 0 to 1 for a few milliseconds; does nothing without vibration. */
  pulse(intensity: number, milliseconds: number): void;
}

/** Both VR hands, for the immersive bow (ADR 0025). */
export interface VrHands {
  hand(handedness: 'left' | 'right'): VrHand | undefined;
  /** The pointing rays only show while a menu needs them. */
  setRaysVisible(visible: boolean): void;
  /** Each new press of A, B, X or Y (never the trigger, never the system button). */
  onMenuButton(listener: () => void): () => void;
}
