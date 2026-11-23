import type { Camera, Raycaster } from 'three';
import type { AimInput } from './types';

/** Wraps any input and drops its shots while closed (for example, phone in portrait). */
export class InputGate implements AimInput {
  private open = true;

  constructor(private readonly inner: AimInput) {}

  setOpen(open: boolean): void {
    this.open = open;
  }

  aim(raycaster: Raycaster, camera: Camera): boolean {
    return this.open && this.inner.aim(raycaster, camera);
  }

  onShoot(listener: () => void): () => void {
    return this.inner.onShoot(() => {
      if (this.open) {
        listener();
      }
    });
  }

  waitForRelease(): void {
    this.inner.waitForRelease();
  }

  dispose(): void {
    this.inner.dispose();
  }
}
