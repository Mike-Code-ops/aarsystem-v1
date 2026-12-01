import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { controllerRay } from './controllerRay';

function pose(position: Vector3, rotation = new Euler(), scale = 1): Matrix4 {
  return new Matrix4().compose(
    position,
    new Quaternion().setFromEuler(rotation),
    new Vector3(scale, scale, scale),
  );
}

function expectVector(actual: Vector3, expected: [number, number, number]): void {
  expect(actual.x).toBeCloseTo(expected[0]);
  expect(actual.y).toBeCloseTo(expected[1]);
  expect(actual.z).toBeCloseTo(expected[2]);
}

describe('controllerRay', () => {
  it('points forward (-Z) from the origin with no rotation', () => {
    const ray = controllerRay(new Matrix4());
    expectVector(ray.origin, [0, 0, 0]);
    expectVector(ray.direction, [0, 0, -1]);
  });

  it('starts at the controller position', () => {
    const ray = controllerRay(pose(new Vector3(0.3, 1.1, -0.2)));
    expectVector(ray.origin, [0.3, 1.1, -0.2]);
    expectVector(ray.direction, [0, 0, -1]);
  });

  it('follows the controller orientation', () => {
    const left = controllerRay(pose(new Vector3(), new Euler(0, Math.PI / 2, 0)));
    expectVector(left.direction, [-1, 0, 0]);
    const up = controllerRay(pose(new Vector3(), new Euler(Math.PI / 2, 0, 0)));
    expectVector(up.direction, [0, 1, 0]);
  });

  it('returns a unit direction even if the pose is scaled', () => {
    const ray = controllerRay(pose(new Vector3(1, 2, 3), new Euler(0.2, -0.4, 0), 3));
    expect(ray.direction.length()).toBeCloseTo(1);
  });

  it('can write into an existing ray', () => {
    const target = controllerRay(new Matrix4());
    const same = controllerRay(pose(new Vector3(0, 2, 0)), target);
    expect(same).toBe(target);
    expectVector(target.origin, [0, 2, 0]);
  });
});
