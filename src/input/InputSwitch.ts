import type { Camera, Raycaster } from 'three';
import type { AimInput } from './types';

/**
 * Uses the screen input (mouse or touch) outside VR and the controllers inside VR. Shots
 * from the input that is not in use are ignored, so scenes never notice the change.
 */
export class InputSwitch implements AimInput {
  private active: AimInput;

  constructor(
    private readonly screen: AimInput,
    private readonly xr: AimInput,
  ) {
    this.active = screen;
  }

  /** Call on entering and leaving VR. The button that started the change is ignored. */
  useXr(inXr: boolean): void {
    this.active = inXr ? this.xr : this.screen;
    this.active.waitForRelease();
  }

  aim(raycaster: Raycaster, camera: Camera): boolean {
    return this.active.aim(raycaster, camera);
  }

  onShoot(listener: () => void): () => void {
    const offScreen = this.screen.onShoot(() => this.forward(this.screen, listener));
    const offXr = this.xr.onShoot(() => this.forward(this.xr, listener));
    return () => {
      offScreen();
      offXr();
    };
  }

  waitForRelease(): void {
    this.active.waitForRelease();
  }

  dispose(): void {
    this.screen.dispose();
    this.xr.dispose();
  }

  private forward(source: AimInput, listener: () => void): void {
    if (source === this.active) {
      listener();
    }
  }
}
