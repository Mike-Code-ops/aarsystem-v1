import type { Camera, Raycaster } from 'three';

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
