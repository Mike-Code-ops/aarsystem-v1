import type { Fog, Object3D, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { SILENT, type SoundEffects } from '../audio/types';
import { InputGate } from '../input/InputGate';
import type { DragonRoute } from './environment/dragonFlight';
import type { ShootingMode } from '../core/types';
import type { InputModality } from '../input/modality';
import type { VrHands } from '../input/types';
import { type SettingsAccess, SettingsStore } from '../settings/SettingsStore';
import type { AimInput } from '../input/types';
import { disposeObject3D } from './disposeObject3D';
import { createRotateNotice } from './RotateNotice';
import { FADE_OUT_SECONDS, fadeLevel } from './ui/motion';
import type { AppScene, SceneContext, SceneFactory } from './types';

const MAX_DELTA_SECONDS = 0.1;

/** Scenery built once and shared by every scene: it is moved between scenes, never freed. */
export interface Backdrop {
  readonly root: Object3D;
  readonly fog?: Fog;
  /** Moves the living parts of the scenery; receives the time in seconds and the dragon route. */
  readonly update?: (seconds: number, route: DragonRoute) => void;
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
  /** Covers the view during a change of scene; without it the change is instant. */
  readonly fader?: Fader;
  readonly sound?: SoundEffects;
  readonly settings?: SettingsAccess;
  readonly modality?: () => InputModality;
  readonly shootingMode?: () => ShootingMode;
  readonly vrHands?: VrHands;
}

/** Something that covers the view: 0 shows the scene, 1 hides it completely. */
export interface Fader {
  setLevel(level: number): void;
}

type FadePhase = 'idle' | 'out' | 'in';

/**
 * Shows one scene at a time, renders it and frees the previous one on each change. The
 * player and the backdrop move into each new scene and are never freed. While mustRotate()
 * is true the game pauses behind a notice and shots are ignored. With a fader, each change
 * fades out, swaps the scene while covered and fades in; shots wait while fading out.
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
  private readonly fader?: Fader;
  private fadePhase: FadePhase = 'idle';
  private fadeElapsed = 0;

  constructor({
    renderer,
    camera,
    player,
    input,
    backdrop,
    mustRotate,
    mustEnterVr,
    fader,
    sound = SILENT,
    settings = new SettingsStore(undefined),
    modality = () => 'mouse',
    shootingMode = () => 'simple',
    vrHands,
  }: SceneManagerOptions) {
    this.fader = fader;
    this.renderer = renderer;
    this.player = player;
    this.backdrop = backdrop;
    this.mustRotate = mustRotate ?? (() => false);
    this.gate = new InputGate(input);
    this.context = {
      camera,
      input: this.gate,
      mustEnterVr: mustEnterVr ?? (() => false),
      sound,
      settings,
      modality,
      shootingMode,
      vrHands,
    };
  }

  /** The change happens in a later frame, never inside an input handler. */
  show(factory: SceneFactory): void {
    this.pending = factory;
    if (this.fader && this.current && this.fadePhase !== 'out') {
      // Fading in already? Start fading out from the current cover, without a jump.
      const level = this.fadePhase === 'in' ? fadeLevel('in', this.fadeElapsed) : 0;
      this.context.sound.play('transition');
      this.fadePhase = 'out';
      this.fadeElapsed = level * FADE_OUT_SECONDS;
    }
  }

  readonly frame = (time: number): void => {
    const delta = this.lastTime === undefined ? 0 : (time - this.lastTime) / 1000;
    this.lastTime = time;
    this.advanceTransition(delta);
    this.backdrop?.update?.(time / 1000, this.current?.dragonRoute ?? 'far');

    const paused = this.mustRotate();
    this.gate.setOpen(!paused && this.fadePhase !== 'out');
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

  private advanceTransition(delta: number): void {
    if (!this.fader) {
      if (this.pending) {
        this.swap(this.pending);
      }
      return;
    }
    if (this.pending && !this.current) {
      this.swap(this.pending);
      this.startPhase('in');
    } else if (this.fadePhase !== 'idle') {
      this.fadeElapsed += delta;
      const level = fadeLevel(this.fadePhase, this.fadeElapsed);
      if (this.fadePhase === 'out' && level >= 1 && this.pending) {
        this.swap(this.pending);
        this.startPhase('in');
      } else if (this.fadePhase === 'in' && level <= 0) {
        this.startPhase('idle');
      }
    }
    this.fader.setLevel(
      this.fadePhase === 'idle' ? 0 : fadeLevel(this.fadePhase, this.fadeElapsed),
    );
  }

  private startPhase(phase: FadePhase): void {
    this.fadePhase = phase;
    this.fadeElapsed = 0;
  }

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
