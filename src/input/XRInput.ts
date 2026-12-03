import {
  BufferGeometry,
  Line,
  LineBasicMaterial,
  Vector3,
  type Camera,
  type Object3D,
  type Raycaster,
  type WebGLRenderer,
  type XRTargetRaySpace,
} from 'three';
import { controllerRay } from './controllerRay';
import type { AimInput } from './types';

const CONTROLLER_COUNT = 2;
// Ends just before the targets (5 m away), so the reticle marks where it hits.
const RAY_LENGTH = 4.5;

/** What three.js passes to controller listeners. */
interface ControllerEvent {
  readonly data: XRInputSource;
  readonly target: XRTargetRaySpace;
}

/**
 * Quest controllers (either hand): the ray comes out of the controller that last pulled its
 * trigger, and the trigger shoots. Each controller shows a line along its ray.
 */
export class XRInput implements AimInput {
  private readonly controllers: XRTargetRaySpace[];
  private readonly connected = new Set<XRTargetRaySpace>();
  private readonly pressed = new Set<XRTargetRaySpace>();
  private readonly listeners = new Set<() => void>();
  private readonly rayGeometry = new BufferGeometry().setFromPoints([
    new Vector3(0, 0, 0),
    new Vector3(0, 0, -RAY_LENGTH),
  ]);
  // Like the rest of the interface, the line skips tone mapping so it stays pure white.
  private readonly rayMaterial = new LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.7,
    toneMapped: false,
  });
  private readonly hands = new Map<XRTargetRaySpace, XRHandedness>();
  private active?: XRTargetRaySpace;
  private lockedUntilRelease = false;
  private mainHand: XRHandedness = 'right';

  constructor(
    renderer: WebGLRenderer,
    private readonly player: Object3D,
  ) {
    this.controllers = Array.from({ length: CONTROLLER_COUNT }, (_, index) => {
      const controller = renderer.xr.getController(index);
      controller.add(new Line(this.rayGeometry, this.rayMaterial));
      controller.addEventListener('connected', this.handleConnected);
      controller.addEventListener('disconnected', this.handleDisconnected);
      controller.addEventListener('selectstart', this.handleSelectStart);
      controller.addEventListener('selectend', this.handleSelectEnd);
      player.add(controller);
      return controller;
    });
  }

  aim(raycaster: Raycaster, camera: Camera): boolean {
    if (!this.active || !this.connected.has(this.active)) {
      return false;
    }
    // The controller pose was just updated by WebXR; refresh its world matrix before reading.
    this.player.updateMatrixWorld(true);
    controllerRay(this.active.matrixWorld, raycaster.ray);
    raycaster.camera = camera;
    return true;
  }

  onShoot(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** The hand the ray comes from at the start (a setting); a trigger pull still switches. */
  setMainHand(hand: XRHandedness): void {
    this.mainHand = hand;
    const preferred = [...this.connected].find((controller) => this.hands.get(controller) === hand);
    if (preferred) {
      this.active = preferred;
    }
  }

  waitForRelease(): void {
    this.lockedUntilRelease = this.pressed.size > 0;
  }

  dispose(): void {
    for (const controller of this.controllers) {
      controller.removeEventListener('connected', this.handleConnected);
      controller.removeEventListener('disconnected', this.handleDisconnected);
      controller.removeEventListener('selectstart', this.handleSelectStart);
      controller.removeEventListener('selectend', this.handleSelectEnd);
      controller.clear();
      this.player.remove(controller);
    }
    this.rayGeometry.dispose();
    this.rayMaterial.dispose();
    this.listeners.clear();
  }

  private readonly handleConnected = ({ data, target: controller }: ControllerEvent): void => {
    this.connected.add(controller);
    this.hands.set(controller, data.handedness);
    // Start with the main hand if there is one; any trigger pull switches hands later.
    if (!this.active || data.handedness === this.mainHand) {
      this.active = controller;
    }
  };

  private readonly handleDisconnected = ({ target: controller }: ControllerEvent): void => {
    this.connected.delete(controller);
    this.pressed.delete(controller);
    if (this.active === controller) {
      this.active = [...this.connected][0];
    }
  };

  private readonly handleSelectStart = ({ target: controller }: ControllerEvent): void => {
    this.active = controller;
    this.pressed.add(controller);
    if (this.lockedUntilRelease) {
      return;
    }
    // Copy so a listener added during this shot does not receive it.
    for (const listener of [...this.listeners]) {
      listener();
    }
  };

  private readonly handleSelectEnd = ({ target: controller }: ControllerEvent): void => {
    this.pressed.delete(controller);
    if (this.pressed.size === 0) {
      this.lockedUntilRelease = false;
    }
  };
}
