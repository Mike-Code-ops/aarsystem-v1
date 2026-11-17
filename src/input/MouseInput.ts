import { Vector2, type Camera, type Raycaster } from 'three';
import type { AimInput } from './types';

const PRIMARY_BUTTON = 0;

/** Aims with the mouse position over the canvas and shoots on left-button press. */
export class MouseInput implements AimInput {
  private readonly pointer = new Vector2();
  private readonly listeners = new Set<() => void>();
  private hasPointer = false;
  private pressed = false;
  private lockedUntilRelease = false;

  constructor(private readonly element: HTMLElement) {
    element.addEventListener('pointermove', this.handleMove);
    element.addEventListener('pointerleave', this.handleLeave);
    element.addEventListener('pointerdown', this.handleDown);
    window.addEventListener('pointerup', this.handleUp);
    element.style.cursor = 'none';
  }

  aim(raycaster: Raycaster, camera: Camera): boolean {
    if (!this.hasPointer) {
      return false;
    }
    raycaster.setFromCamera(this.pointer, camera);
    return true;
  }

  onShoot(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  waitForRelease(): void {
    this.lockedUntilRelease = this.pressed;
  }

  dispose(): void {
    this.element.removeEventListener('pointermove', this.handleMove);
    this.element.removeEventListener('pointerleave', this.handleLeave);
    this.element.removeEventListener('pointerdown', this.handleDown);
    window.removeEventListener('pointerup', this.handleUp);
    this.element.style.cursor = '';
    this.listeners.clear();
  }

  private readonly handleMove = (event: PointerEvent): void => {
    const rect = this.element.getBoundingClientRect();
    this.pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.hasPointer = true;
  };

  private readonly handleLeave = (): void => {
    this.hasPointer = false;
  };

  private readonly handleDown = (event: PointerEvent): void => {
    if (event.button !== PRIMARY_BUTTON) {
      return;
    }
    this.handleMove(event);
    this.pressed = true;
    if (this.lockedUntilRelease) {
      return;
    }
    // Copy so a listener added during this shot does not receive it.
    for (const listener of [...this.listeners]) {
      listener();
    }
  };

  private readonly handleUp = (event: PointerEvent): void => {
    if (event.button !== PRIMARY_BUTTON) {
      return;
    }
    this.pressed = false;
    this.lockedUntilRelease = false;
  };
}
