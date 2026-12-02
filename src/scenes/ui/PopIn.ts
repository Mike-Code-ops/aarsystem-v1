import type { Object3D } from 'three';
import { popScale } from './motion';

/** Makes an object grow into place after a delay. Call update(delta) every frame. */
export class PopIn {
  private elapsed = 0;

  constructor(
    private readonly object: Object3D,
    private readonly delay = 0,
  ) {
    object.scale.setScalar(popScale(0, delay));
  }

  replay(): void {
    this.elapsed = 0;
  }

  update(deltaSeconds: number): void {
    this.elapsed += deltaSeconds;
    this.object.scale.setScalar(popScale(this.elapsed, this.delay));
  }
}
