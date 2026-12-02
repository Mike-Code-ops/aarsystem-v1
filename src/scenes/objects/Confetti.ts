import {
  Color,
  DoubleSide,
  InstancedMesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  type Vector3,
} from 'three';
import type { Point3 } from './arrowFlight';
import { CONFETTI_SECONDS, confettiPosition } from './confettiMotion';

const PIECES = 40;
// Bright and friendly, never red.
const COLORS = [0xffd23f, 0x3a86d4, 0x9fd3f5, 0x34c759, 0xb89cff, 0xffffff, 0xffa94d];

/** A burst of paper confetti over a target hit right. One draw call for all the pieces. */
export class Confetti {
  readonly mesh: InstancedMesh;
  private readonly material = new MeshBasicMaterial({
    side: DoubleSide,
    transparent: true,
    toneMapped: false,
  });
  private readonly placer = new Object3D();
  private readonly velocities: Point3[] = [];
  private readonly spins: Point3[] = [];
  private origin: Point3 = { x: 0, y: 0, z: 0 };
  private elapsed = Infinity;

  constructor() {
    this.mesh = new InstancedMesh(new PlaneGeometry(0.07, 0.11), this.material, PIECES);
    const color = new Color();
    for (let i = 0; i < PIECES; i++) {
      this.mesh.setColorAt(i, color.setHex(COLORS[i % COLORS.length]));
    }
    // The pieces move every frame; their bounds would be stale, so never cull them.
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  burst(at: Vector3): void {
    this.origin = { x: at.x, y: at.y, z: at.z };
    this.velocities.length = 0;
    this.spins.length = 0;
    for (let i = 0; i < PIECES; i++) {
      this.velocities.push({
        x: spread(1.8),
        y: 1.2 + Math.random() * 1.6,
        z: 0.2 + Math.random(),
      });
      this.spins.push({ x: spread(9), y: spread(9), z: spread(9) });
    }
    this.elapsed = 0;
    this.mesh.visible = true;
  }

  update(deltaSeconds: number): void {
    if (!this.mesh.visible) {
      return;
    }
    this.elapsed += deltaSeconds;
    if (this.elapsed >= CONFETTI_SECONDS) {
      this.mesh.visible = false;
      return;
    }
    // Fades out during the last third.
    this.material.opacity = Math.min(1, (CONFETTI_SECONDS - this.elapsed) / (CONFETTI_SECONDS / 3));
    for (let i = 0; i < PIECES; i++) {
      const { x, y, z } = confettiPosition(this.origin, this.velocities[i], this.elapsed);
      const spin = this.spins[i];
      this.placer.position.set(x, y, z);
      this.placer.rotation.set(spin.x * this.elapsed, spin.y * this.elapsed, spin.z * this.elapsed);
      this.placer.updateMatrix();
      this.mesh.setMatrixAt(i, this.placer.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

function spread(range: number): number {
  return (Math.random() * 2 - 1) * range;
}
