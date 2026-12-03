import { create } from 'nipplejs';
import { Vector2, type Camera, type Raycaster } from 'three';
import { AIM_SPEED, moveAim, type ScreenVector } from './aimMotion';
import './touchControls.css';
import type { AimInput } from './types';

const MAX_DELTA_SECONDS = 0.1;
const JOYSTICK_SIZE = 130;
const REST: ScreenVector = { x: 0, y: 0 };

/**
 * Phone controls: a nipplejs joystick (bottom right) moves the reticle and a big button
 * (bottom left) shoots. They are HTML on purpose: phones are never used with the headset
 * (ADR 0017).
 */
export class TouchInput implements AimInput {
  private readonly pointer = new Vector2();
  private readonly listeners = new Set<() => void>();
  private readonly root = document.createElement('div');
  private readonly shootButton = document.createElement('button');
  private readonly joystick: ReturnType<typeof create>;
  private position: ScreenVector = REST;
  private stick: ScreenVector = REST;
  private lastAimTime?: number;
  private shootPointerId?: number;
  private lockedUntilRelease = false;
  private speed = AIM_SPEED;

  constructor(private readonly canvas: HTMLElement) {
    const zone = document.createElement('div');
    zone.className = 'touch-joystick';
    this.shootButton.type = 'button';
    this.shootButton.className = 'touch-shoot';
    this.shootButton.textContent = 'Disparar';
    this.root.className = 'touch-controls';
    this.root.append(this.shootButton, zone);
    document.body.append(this.root);

    this.joystick = create({
      zone,
      mode: 'static',
      position: { left: '50%', top: '50%' },
      size: JOYSTICK_SIZE,
      color: { front: '#ffc83d', back: 'rgba(255, 255, 255, 0.45)' },
      restOpacity: 0.8,
    });
    this.joystick.on('move', (event) => {
      this.stick = event.data.vector;
    });
    this.joystick.on('end', () => {
      this.stick = REST;
    });

    this.shootButton.addEventListener('pointerdown', this.handlePress);
    this.shootButton.addEventListener('pointerup', this.handleRelease);
    this.shootButton.addEventListener('pointercancel', this.handleRelease);
    this.shootButton.addEventListener('contextmenu', preventDefault);
  }

  aim(raycaster: Raycaster, camera: Camera): boolean {
    const now = performance.now();
    const delta =
      this.lastAimTime === undefined
        ? 0
        : Math.min((now - this.lastAimTime) / 1000, MAX_DELTA_SECONDS);
    this.lastAimTime = now;
    const { width, height } = this.canvas.getBoundingClientRect();
    this.position = moveAim(this.position, this.stick, delta, width / height, this.speed);
    this.pointer.set(this.position.x, this.position.y);
    raycaster.setFromCamera(this.pointer, camera);
    return true;
  }

  /** Screen heights per second at full push (a setting: slow, normal or fast). */
  setSpeed(speed: number): void {
    this.speed = speed;
  }

  onShoot(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  waitForRelease(): void {
    this.lockedUntilRelease = this.shootPointerId !== undefined;
  }

  dispose(): void {
    this.joystick.destroy();
    this.root.remove();
    this.listeners.clear();
  }

  private readonly handlePress = (event: PointerEvent): void => {
    event.preventDefault();
    if (this.shootPointerId !== undefined) {
      return;
    }
    // Capture so the release arrives here even if the finger slides off the button.
    this.shootButton.setPointerCapture(event.pointerId);
    this.shootPointerId = event.pointerId;
    this.shootButton.classList.add('is-pressed');
    if (this.lockedUntilRelease) {
      return;
    }
    // Copy so a listener added during this shot does not receive it.
    for (const listener of [...this.listeners]) {
      listener();
    }
  };

  private readonly handleRelease = (event: PointerEvent): void => {
    if (event.pointerId !== this.shootPointerId) {
      return;
    }
    this.shootPointerId = undefined;
    this.lockedUntilRelease = false;
    this.shootButton.classList.remove('is-pressed');
  };
}

function preventDefault(event: Event): void {
  event.preventDefault();
}
