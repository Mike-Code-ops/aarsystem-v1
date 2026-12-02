import type { Fog, Object3D, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { InputGate } from '../input/InputGate';
import type { AimInput } from '../input/types';
import { disposeObject3D } from './disposeObject3D';
import { createRotateNotice } from './RotateNotice';
import type { AppScene, SceneContext, SceneFactory } from './types';

const MAX_DELTA_SECONDS = 0.1;

/** Scenery built once and shared by every scene: it is moved between scenes, never freed. */
export interface Backdrop {
  readonly root: Object3D;
  readonly fog?: Fog;
  /** Moves the living parts of the scenery; receives the time in seconds. */
  readonly update?: (seconds: number) => void;
}

export interface SceneManagerOptions {
  readonly renderer: WebGLRenderer;
  readonly camera: PerspectiveCamera;
  /** Holds the camera (and the VR controllers); it moves into whichever scene is shown. */
  readonly player: Object3D;
  readonly input: AimInput;
  readonly backdrop?: Backdrop;
  /** True while a phone is in portrait: the game pauses behind "Gira tu celular". */
  readonly mustRotate?: () => boolean;
  /** True on a device with VR while outside it; the welcome then only shows a notice. */
  readonly mustEnterVr?: () => boolean;
}

/**
 * Shows one scene at a time, renders it and frees the previous one on each change. The
 * player and the backdrop move into each new scene and are never freed. While mustRotate()
 * is true the game pauses behind a notice and shots are ignored.
 */
export class SceneManager {
  private readonly renderer: WebGLRenderer;
  private readonly player: Object3D;
  private readonly backdrop?: Backdrop;
  private readonly mustRotate: () => boolean;
  private readonly context: SceneContext;
  private readonly gate: InputGate;
  private current?: AppScene;
  private pending?: SceneFactory;
  private lastTime?: number;
  private rotateNotice?: Scene;

  constructor({
    renderer,
    camera,
    player,
    input,
    backdrop,
    mustRotate,
    mustEnterVr,
  }: SceneManagerOptions) {
    this.renderer = renderer;
    this.player = player;
    this.backdrop = backdrop;
    this.mustRotate = mustRotate ?? (() => false);
    this.gate = new InputGate(input);
    this.context = { camera, input: this.gate, mustEnterVr: mustEnterVr ?? (() => false) };
  }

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
    this.backdrop?.update?.(time / 1000);

    const paused = this.mustRotate();
    this.gate.setOpen(!paused);
    if (paused) {
      this.rotateNotice ??= createRotateNotice(this.context.camera);
      this.renderer.render(this.rotateNotice, this.context.camera);
      return;
    }
    if (!this.current) {
      return;
    }
    this.current.update(Math.min(delta, MAX_DELTA_SECONDS));
    this.renderer.render(this.current.scene, this.context.camera);
  };

  private swap(factory: SceneFactory): void {
    this.pending = undefined;
    if (this.current) {
      // The shared objects outlive every scene, so take them out before freeing the scene.
      this.current.scene.remove(...this.sharedObjects());
      this.current.dispose();
      disposeObject3D(this.current.scene);
    }
    this.context.input.waitForRelease();
    this.current = factory(this.context);
    this.current.scene.add(...this.sharedObjects());
    this.current.scene.fog = this.backdrop?.fog ?? null;
  }

  private sharedObjects(): Object3D[] {
    return this.backdrop ? [this.backdrop.root, this.player] : [this.player];
  }
}
