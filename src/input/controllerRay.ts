import { Ray, Vector3, type Matrix4 } from 'three';

// A WebXR target ray points along -Z of its space.
const FORWARD = new Vector3(0, 0, -1);

/** The pointing ray of a controller, from its world matrix (position and orientation). */
export function controllerRay(matrixWorld: Matrix4, target: Ray = new Ray()): Ray {
  target.origin.setFromMatrixPosition(matrixWorld);
  target.direction.copy(FORWARD).transformDirection(matrixWorld);
  return target;
}
