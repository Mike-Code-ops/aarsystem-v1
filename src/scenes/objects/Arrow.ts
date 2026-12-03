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
import { arrowPosition, flightSeconds } from './arrowFlight';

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
export class Arrow {
  readonly object = new Group();
  private readonly from = new Vector3();
  private readonly to = new Vector3();
  private readonly look = new Vector3();
  private elapsed = 0;
  private duration = 0;
  private onArrive?: () => void;

  constructor() {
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
    this.object.add(arrow);
    this.object.visible = false;
  }

  get isFlying(): boolean {
    return this.onArrive !== undefined;
  }

  launch(from: Vector3, to: Vector3, onArrive: () => void): void {
    this.from.copy(from);
    this.to.copy(to);
    this.elapsed = 0;
    this.duration = flightSeconds(from, to);
    this.onArrive = onArrive;
    this.object.visible = true;
    this.place(0);
  }

  hide(): void {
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
    const here = arrowPosition(this.from, this.to, t);
    const ahead = arrowPosition(this.from, this.to, Math.min(t + 0.02, 1));
    this.object.position.set(here.x, here.y, here.z);
    if (t < 1) {
      this.object.lookAt(this.look.set(ahead.x, ahead.y, ahead.z));
    }
  }
}
