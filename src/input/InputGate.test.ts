import { Raycaster, PerspectiveCamera } from 'three';
import { describe, expect, it } from 'vitest';
import { InputGate } from './InputGate';
import type { AimInput } from './types';

function fakeInput(): AimInput & { shoot(): void; released: number } {
  const listeners = new Set<() => void>();
  return {
    released: 0,
    aim: () => true,
    onShoot(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    waitForRelease() {
      this.released++;
    },
    dispose: () => listeners.clear(),
    shoot: () => listeners.forEach((listener) => listener()),
  };
}

describe('InputGate', () => {
  it('passes shots and aim through while open', () => {
    const inner = fakeInput();
    const gate = new InputGate(inner);
    let shots = 0;
    gate.onShoot(() => shots++);
    inner.shoot();
    expect(shots).toBe(1);
    expect(gate.aim(new Raycaster(), new PerspectiveCamera())).toBe(true);
  });

  it('drops shots and aim while closed, and lets them through again when reopened', () => {
    const inner = fakeInput();
    const gate = new InputGate(inner);
    let shots = 0;
    gate.onShoot(() => shots++);
    gate.setOpen(false);
    inner.shoot();
    expect(shots).toBe(0);
    expect(gate.aim(new Raycaster(), new PerspectiveCamera())).toBe(false);
    gate.setOpen(true);
    inner.shoot();
    expect(shots).toBe(1);
  });

  it('forwards waitForRelease and unsubscribing', () => {
    const inner = fakeInput();
    const gate = new InputGate(inner);
    let shots = 0;
    const unsubscribe = gate.onShoot(() => shots++);
    gate.waitForRelease();
    expect(inner.released).toBe(1);
    unsubscribe();
    inner.shoot();
    expect(shots).toBe(0);
  });
});
