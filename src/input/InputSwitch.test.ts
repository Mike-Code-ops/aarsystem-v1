import { PerspectiveCamera, Raycaster } from 'three';
import { describe, expect, it } from 'vitest';
import { InputSwitch } from './InputSwitch';
import type { AimInput } from './types';

function fakeInput(aims: boolean) {
  const listeners = new Set<() => void>();
  const input = {
    released: 0,
    disposed: false,
    aim: () => aims,
    onShoot(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    waitForRelease() {
      input.released++;
    },
    dispose() {
      input.disposed = true;
    },
    shoot: () => [...listeners].forEach((listener) => listener()),
  };
  return input satisfies AimInput;
}

const aim = (input: AimInput) => input.aim(new Raycaster(), new PerspectiveCamera());

describe('InputSwitch', () => {
  it('starts with the screen input', () => {
    const screen = fakeInput(true);
    const xr = fakeInput(false);
    const input = new InputSwitch(screen, xr);
    let shots = 0;
    input.onShoot(() => shots++);
    screen.shoot();
    xr.shoot();
    expect(shots).toBe(1);
    expect(aim(input)).toBe(true);
  });

  it('uses only the controllers while in VR, and the screen again after leaving', () => {
    const screen = fakeInput(true);
    const xr = fakeInput(false);
    const input = new InputSwitch(screen, xr);
    let shots = 0;
    input.onShoot(() => shots++);

    input.useXr(true);
    screen.shoot();
    xr.shoot();
    expect(shots).toBe(1);
    expect(aim(input)).toBe(false);

    input.useXr(false);
    xr.shoot();
    screen.shoot();
    expect(shots).toBe(2);
  });

  it('ignores the held button of the input it switches to', () => {
    const screen = fakeInput(true);
    const xr = fakeInput(true);
    const input = new InputSwitch(screen, xr);
    input.useXr(true);
    expect(xr.released).toBe(1);
    input.useXr(false);
    expect(screen.released).toBe(1);
    input.waitForRelease();
    expect(screen.released).toBe(2);
  });

  it('unsubscribes from both inputs and disposes both', () => {
    const screen = fakeInput(true);
    const xr = fakeInput(true);
    const input = new InputSwitch(screen, xr);
    let shots = 0;
    const off = input.onShoot(() => shots++);
    off();
    screen.shoot();
    expect(shots).toBe(0);
    input.dispose();
    expect(screen.disposed && xr.disposed).toBe(true);
  });
});
