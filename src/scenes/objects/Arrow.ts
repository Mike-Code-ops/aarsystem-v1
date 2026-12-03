import {
  ConeGeometry,
  CylinderGeometry,
  Group,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  type PerspectiveCamera,
  Quaternion,
  Vector3,
} from 'three';
import type { Shot } from '../AimController';
import { merge, piece } from '../environment/lowPoly';
import { PALETTE } from '../ui/palette';
import { type Point3, arrowPosition, flightSeconds } from './arrowFlight';

const LENGTH = 0.75;
// With a mouse or a finger the shot starts at the eye; the arrow leaves from a bow below it.
const BOW_OFFSET = { right: 0.25, down: 0.3, forward: 0.4 };

/** Where the arrow leaves from: the VR controller, or a bow below and right of the eye. */
export function bowPosition({ origin }: Shot, camera: PerspectiveCamera): Vector3 {
  const eye = camera.getWorldPosition(new Vector3());
  if (origin.distanceTo(eye) > 0.05) {
    return origin.clone();
  }
  const { right, down, forward } = BOW_OFFSET;
  return new Vector3(right, -down, -forward)
    .applyQuaternion(camera.getWorldQuaternion(new Quaternion()))
    .add(eye);
}

/**
 * A simple arrow that flies from the bow to where the target was hit, in under half a second,
 * and stays stuck there until hide().
 */
/** Builds the arrow mesh: tip at the origin, pointing to +Z. Used flying and on the bow. */
export function createArrowMesh(): Group {
  // Its own material: a scene frees its materials when it closes, the scenery's must stay.
  const material = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const alongZ = (z: number) =>
    new Matrix4().makeTranslation(0, 0, z).multiply(new Matrix4().makeRotationX(Math.PI / 2));
  const arrow = new Mesh(
    merge([
      piece(new CylinderGeometry(0.012, 0.012, LENGTH, 5), PALETTE.wood, alongZ(0)),
      piece(new ConeGeometry(0.035, 0.12, 5), 0xd9dee6, alongZ(LENGTH / 2 + 0.05)),
      piece(new ConeGeometry(0.05, 0.14, 3), 0xffd23f, alongZ(-LENGTH / 2 + 0.05)),
    ]),
    material,
  );
  // The tip sits at the origin, so the arrow stops with its point in the target.
  arrow.position.z = -LENGTH / 2 - 0.1;
  const group = new Group();
  group.add(arrow);
  return group;
}

/** From the tip to the back (the nock) of the arrow, in meters. */
export const ARROW_LENGTH = LENGTH + 0.1;

/**
 * A simple arrow that flies along a path (a straight shot with a small arc, or a gravity
 * curve from the bow) in under half a second, and stays stuck where it lands until hide().
 */
export class Arrow {
  readonly object = createArrowMesh();
  private readonly look = new Vector3();
  private path: (progress: number) => Point3 = () => ({ x: 0, y: 0, z: 0 });
  private elapsed = 0;
  private duration = 0;
  private onArrive?: () => void;

  constructor() {
    this.object.visible = false;
  }

  get isFlying(): boolean {
    return this.onArrive !== undefined;
  }

  /** A direct shot (mouse, finger or VR ray): from the bow to the point hit, with a small arc. */
  launch(from: Vector3, to: Vector3, onArrive: () => void): void {
    const start = from.clone();
    const end = to.clone();
    this.fly((t) => arrowPosition(start, end, t), flightSeconds(start, end), onArrive);
  }

  fly(path: (progress: number) => Point3, seconds: number, onArrive: () => void): void {
    this.path = path;
    this.elapsed = 0;
    this.duration = Math.max(seconds, 0.01);
    this.onArrive = onArrive;
    this.object.visible = true;
    this.place(0);
  }

  hide(): void {
    this.onArrive = undefined;
    this.object.visible = false;
  }

  update(deltaSeconds: number): void {
    if (!this.onArrive) {
      return;
    }
    this.elapsed += deltaSeconds;
    const t = Math.min(this.elapsed / this.duration, 1);
    this.place(t);
    if (t >= 1) {
      const arrive = this.onArrive;
      this.onArrive = undefined;
      arrive();
    }
  }

  private place(t: number): void {
    const here = this.path(t);
    this.object.position.set(here.x, here.y, here.z);
    if (t < 1) {
      const ahead = this.path(Math.min(t + 0.02, 1));
      this.object.lookAt(this.look.set(ahead.x, ahead.y, ahead.z));
    }
  }
}
