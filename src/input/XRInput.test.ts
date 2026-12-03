import { Group, PerspectiveCamera, Raycaster, Vector3, type WebGLRenderer } from 'three';
import { describe, expect, it } from 'vitest';
import { XRInput } from './XRInput';

/** A renderer whose only WebXR part is getController, enough to drive XRInput. */
function setup() {
  const controllers = [new Group(), new Group()];
  const renderer = { xr: { getController: (index: number) => controllers[index] } };
  const player = new Group();
  const input = new XRInput(renderer as unknown as WebGLRenderer, player);
  let shots = 0;
  input.onShoot(() => shots++);
  // Event types belong to three's XR map; the cast keeps the helper short.
  const fire = (index: number, type: string, handedness: XRHandedness = 'right') =>
    controllers[index].dispatchEvent({ type, data: { handedness } } as never);
  return { controllers, player, input, fire, shots: () => shots };
}

function aimFrom(input: XRInput): Raycaster | null {
  const raycaster = new Raycaster();
  return input.aim(raycaster, new PerspectiveCamera()) ? raycaster : null;
}

describe('XRInput', () => {
  it('adds both controllers, each with a ray line, to the player', () => {
    const { controllers, player } = setup();
    for (const controller of controllers) {
      expect(controller.parent).toBe(player);
      expect(controller.children).toHaveLength(1);
    }
  });

  it('has no aim until a controller connects', () => {
    const { input, fire } = setup();
    expect(aimFrom(input)).toBeNull();
    fire(0, 'connected');
    expect(aimFrom(input)).not.toBeNull();
  });

  it('aims from the active controller pose', () => {
    const { controllers, input, fire } = setup();
    controllers[1].position.set(0.2, 1.1, -0.3);
    fire(1, 'connected');
    const ray = aimFrom(input)!.ray;
    expect(ray.origin.distanceTo(new Vector3(0.2, 1.1, -0.3))).toBeCloseTo(0);
    expect(ray.direction.z).toBeCloseTo(-1);
  });

  it('prefers the right hand and switches to whichever trigger is pulled', () => {
    const { controllers, input, fire } = setup();
    controllers[0].position.set(-0.3, 1, 0);
    controllers[1].position.set(0.3, 1, 0);
    fire(0, 'connected', 'right');
    fire(1, 'connected', 'left');
    expect(aimFrom(input)!.ray.origin.x).toBeCloseTo(-0.3);
    fire(1, 'selectstart', 'left');
    expect(aimFrom(input)!.ray.origin.x).toBeCloseTo(0.3);
  });

  it('shoots on each trigger pull', () => {
    const { fire, shots } = setup();
    fire(0, 'connected');
    fire(0, 'selectstart');
    fire(0, 'selectend');
    fire(0, 'selectstart');
    expect(shots()).toBe(2);
  });

  it('waitForRelease ignores the held trigger until it is released', () => {
    const { input, fire, shots } = setup();
    fire(0, 'connected');
    fire(0, 'selectstart');
    input.waitForRelease();
    fire(1, 'selectstart', 'left'); // another trigger while the first is still held
    expect(shots()).toBe(1);
    fire(0, 'selectend');
    fire(1, 'selectend', 'left');
    fire(0, 'selectstart');
    expect(shots()).toBe(2);
  });

  it('waitForRelease does nothing when no trigger is held', () => {
    const { input, fire, shots } = setup();
    fire(0, 'connected');
    input.waitForRelease();
    fire(0, 'selectstart');
    expect(shots()).toBe(1);
  });

  it('falls back to the other controller when the active one disconnects', () => {
    const { controllers, input, fire } = setup();
    controllers[1].position.set(0.5, 0, 0);
    fire(0, 'connected', 'right');
    fire(1, 'connected', 'left');
    fire(0, 'disconnected');
    expect(aimFrom(input)!.ray.origin.x).toBeCloseTo(0.5);
    fire(1, 'disconnected', 'left');
    expect(aimFrom(input)).toBeNull();
  });

  it('removes the controllers and stops shooting when disposed', () => {
    const { controllers, player, input, fire, shots } = setup();
    input.dispose();
    expect(player.children).toHaveLength(0);
    expect(controllers[0].children).toHaveLength(0);
    fire(0, 'selectstart');
    expect(shots()).toBe(0);
  });

  it('uses the player transform, so moving the player moves the ray', () => {
    const { player, input, fire } = setup();
    fire(0, 'connected');
    player.position.set(0, 0.4, 0);
    expect(aimFrom(input)!.ray.origin.y).toBeCloseTo(0.4);
  });

  it('starts with the main hand chosen in the settings', () => {
    const { controllers, input, fire } = setup();
    input.setMainHand('left');
    controllers[0].position.set(0.3, 1, 0);
    controllers[1].position.set(-0.3, 1, 0);
    fire(0, 'connected', 'right');
    fire(1, 'connected', 'left');
    expect(aimFrom(input)!.ray.origin.x).toBeCloseTo(-0.3);
  });

  it('switches to the new main hand when the setting changes', () => {
    const { controllers, input, fire } = setup();
    controllers[0].position.set(0.3, 1, 0);
    controllers[1].position.set(-0.3, 1, 0);
    fire(0, 'connected', 'right');
    fire(1, 'connected', 'left');
    input.setMainHand('left');
    expect(aimFrom(input)!.ray.origin.x).toBeCloseTo(-0.3);
    input.setMainHand('right');
    expect(aimFrom(input)!.ray.origin.x).toBeCloseTo(0.3);
  });

  it('gives each hand with its trigger and a vibration that never fails', () => {
    const { controllers, input, fire } = setup();
    expect(input.hand('left')).toBeUndefined();
    fire(1, 'connected', 'left');
    const left = input.hand('left')!;
    expect(left.space).toBe(controllers[1]);
    expect(left.pressed).toBe(false);
    fire(1, 'selectstart', 'left');
    expect(input.hand('left')!.pressed).toBe(true);
    expect(() => left.pulse(0.5, 50)).not.toThrow();
  });

  it('hides and shows the rays', () => {
    const { controllers, input } = setup();
    input.setRaysVisible(false);
    expect(controllers.every((c) => c.children.every((line) => !line.visible))).toBe(true);
    input.setRaysVisible(true);
    expect(controllers.every((c) => c.children.every((line) => line.visible))).toBe(true);
  });

  it('tells once per press of A, never for B, X, Y or the trigger', () => {
    const { controllers, input } = setup();
    const right = Array.from({ length: 6 }, () => ({ pressed: false }));
    const left = Array.from({ length: 6 }, () => ({ pressed: false }));
    controllers[0].dispatchEvent({
      type: 'connected',
      data: { handedness: 'right', gamepad: { buttons: right } },
    } as never);
    controllers[1].dispatchEvent({
      type: 'connected',
      data: { handedness: 'left', gamepad: { buttons: left } },
    } as never);
    let presses = 0;
    const stop = input.onPauseButton(() => presses++);
    right[0].pressed = true; // trigger
    right[5].pressed = true; // B
    left[4].pressed = true; // X
    left[5].pressed = true; // Y
    input.update();
    expect(presses).toBe(0);
    right[4].pressed = true; // A
    input.update();
    input.update();
    expect(presses).toBe(1);
    right[4].pressed = false;
    input.update();
    right[4].pressed = true;
    input.update();
    expect(presses).toBe(2);
    stop();
    right[4].pressed = false;
    input.update();
    right[4].pressed = true;
    input.update();
    expect(presses).toBe(2);
  });
});
