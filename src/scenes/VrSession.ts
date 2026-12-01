import type { Object3D, PerspectiveCamera, WebGLRenderer } from 'three';
import { EYE_HEIGHT, placeCamera } from './viewport';
import { playerOffsetFor } from './vrCalibration';
import './enterVrButton.css';

export interface VrSessionOptions {
  readonly renderer: WebGLRenderer;
  readonly camera: PerspectiveCamera;
  readonly player: Object3D;
  readonly onEnter: () => void;
  readonly onExit: () => void;
}

/**
 * Entering and leaving VR. Shows an HTML "Entrar a realidad virtual" button (it is only
 * seen outside the headset, ADR 0018), uses the 'local-floor' space and, on the first VR
 * frame, shifts the player so the play area sits at the designed eye height.
 */
export class VrSession {
  private readonly button = document.createElement('button');
  private needsCalibration = false;

  constructor(private readonly options: VrSessionOptions) {
    const { renderer } = options;
    renderer.xr.enabled = true;
    renderer.xr.setReferenceSpaceType('local-floor');
    renderer.xr.setFoveation(1);
    renderer.xr.addEventListener('sessionstart', this.handleStart);
    renderer.xr.addEventListener('sessionend', this.handleEnd);

    this.button.type = 'button';
    this.button.className = 'enter-vr';
    this.button.textContent = 'Entrar a realidad virtual';
    this.button.addEventListener('click', this.enter);
    document.body.append(this.button);
  }

  /** Call every frame with the XRFrame that setAnimationLoop passes (undefined outside VR). */
  update(frame?: XRFrame): void {
    if (!this.needsCalibration || !frame) {
      return;
    }
    const space = this.options.renderer.xr.getReferenceSpace();
    const pose = space ? frame.getViewerPose(space) : undefined;
    if (!pose) {
      return;
    }
    const offset = playerOffsetFor(pose.transform.position, EYE_HEIGHT);
    this.options.player.position.set(offset.x, offset.y, offset.z);
    this.needsCalibration = false;
  }

  private readonly enter = async (): Promise<void> => {
    if (!navigator.xr) {
      return;
    }
    this.button.disabled = true;
    try {
      const session = await navigator.xr.requestSession('immersive-vr', {
        optionalFeatures: ['local-floor'],
      });
      await this.options.renderer.xr.setSession(session);
    } catch (error) {
      console.error('Could not start the VR session', error);
    } finally {
      this.button.disabled = false;
    }
  };

  private readonly handleStart = (): void => {
    this.needsCalibration = true;
    this.button.hidden = true;
    this.options.onEnter();
  };

  private readonly handleEnd = (): void => {
    const { player, camera } = this.options;
    player.position.set(0, 0, 0);
    placeCamera(camera);
    this.button.hidden = false;
    this.options.onExit();
  };
}
