import type { WebGLRenderer } from 'three';
import { disposeObject3D } from './disposeObject3D';
import type { AppScene, SceneContext, SceneFactory } from './types';

const MAX_DELTA_SECONDS = 0.1;

/** Shows one scene at a time, renders it and frees the previous one on each change. */
export class SceneManager {
  private current?: AppScene;
  private pending?: SceneFactory;
  private lastTime?: number;

  constructor(
    private readonly renderer: WebGLRenderer,
    private readonly context: SceneContext,
  ) {}

  /** The change happens at the start of the next frame, never inside an input handler. */
  show(factory: SceneFactory): void {
    this.pending = factory;
  }

  readonly frame = (time: number): void => {
    if (this.pending) {
      this.swap(this.pending);
    }
    const delta = this.lastTime === undefined ? 0 : (time - this.lastTime) / 1000;
    this.lastTime = time;
    if (!this.current) {
      return;
    }
    this.current.update(Math.min(delta, MAX_DELTA_SECONDS));
    this.renderer.render(this.current.scene, this.context.camera);
  };

  private swap(factory: SceneFactory): void {
    this.pending = undefined;
    if (this.current) {
      this.current.dispose();
      disposeObject3D(this.current.scene);
    }
    this.context.input.waitForRelease();
    this.current = factory(this.context);
  }
}
