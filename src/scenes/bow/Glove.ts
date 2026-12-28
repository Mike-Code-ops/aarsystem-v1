import { BoxGeometry, type BufferGeometry, Matrix4, Mesh, MeshLambertMaterial } from 'three';
import { merge, piece } from '../environment/lowPoly';
import type { BowPhase } from './bowMechanics';

/** Soft leather glove with a golden cuff: never red, never green. */
export const GLOVE_COLORS = { leather: 0x9a6640, seam: 0x7a4e2f, cuff: 0xc8963c } as const;

/** Open and relaxed, closed in a pinch on the string, or wrapped around the bow's grip. */
export type GlovePose = 'open' | 'pinch' | 'grip';

/** The drawing hand pinches only while it holds the string. */
export function drawHandPose(phase: BowPhase): GlovePose {
  return phase === 'drawing' ? 'pinch' : 'open';
}

const FINGERS = [0.026, 0.009, -0.008, -0.025];

/**
 * A simple low-poly glove for a right hand: fingers towards -Z, palm towards -X, thumb up.
 * setMirrored(true) turns it into a left hand. Each pose is a ready geometry, swapped at once.
 */
export class Glove {
  readonly object: Mesh<BufferGeometry, MeshLambertMaterial>;
  private readonly poses: Record<GlovePose, BufferGeometry>;

  constructor(pose: GlovePose) {
    this.poses = { open: openHand(), pinch: pinchingHand(), grip: grippingHand() };
    this.object = new Mesh(
      this.poses[pose],
      new MeshLambertMaterial({ vertexColors: true, flatShading: true }),
    );
    this.object.name = 'glove';
  }

  setPose(pose: GlovePose): void {
    this.object.geometry = this.poses[pose];
  }

  /** A negative scale mirrors it; three.js keeps the faces the right way out. */
  setMirrored(mirrored: boolean): void {
    this.object.scale.x = mirrored ? -1 : 1;
  }

  dispose(): void {
    this.object.removeFromParent();
    Object.values(this.poses).forEach((geometry) => geometry.dispose());
    this.object.material.dispose();
  }
}

const at = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z);
const turnY = (angle: number) => new Matrix4().makeRotationY(angle);
const box = (width: number, height: number, depth: number) => new BoxGeometry(width, height, depth);

/**
 * The back of the hand, the cuff and a thumb turned `thumbTurn` radians towards the palm,
 * shared by every pose (the palm at the origin).
 */
function handBody(thumbTurn: number, thumbAt: [number, number, number]): BufferGeometry[] {
  return [
    piece(box(0.032, 0.072, 0.075), GLOVE_COLORS.leather, at(0, 0, 0)),
    piece(box(0.038, 0.064, 0.022), GLOVE_COLORS.cuff, at(0.002, 0, 0.048)),
    piece(
      box(0.02, 0.02, 0.05),
      GLOVE_COLORS.seam,
      at(...thumbAt)
        .multiply(turnY(thumbTurn))
        .multiply(at(0, 0, -0.022)),
    ),
  ];
}

/** Four fingers from the knuckles, each bent towards the palm by `curl` radians. */
function fingers(curl: number, length: number): BufferGeometry[] {
  return FINGERS.map((y, index) =>
    piece(
      box(0.018, 0.015, length),
      index % 2 === 0 ? GLOVE_COLORS.leather : GLOVE_COLORS.seam,
      at(0, y, -0.035)
        .multiply(turnY(curl))
        .multiply(at(0, 0, -length / 2)),
    ),
  );
}

function openHand(): BufferGeometry {
  return merge([...handBody(0.5, [-0.012, 0.04, -0.01]), ...fingers(0.25, 0.065)]);
}

/** Closed in a pinch: thumb and index meet at the origin, the hand behind it. */
function pinchingHand(): BufferGeometry {
  const hand = merge([...handBody(1.1, [-0.018, 0.035, -0.01]), ...fingers(1.25, 0.05)]);
  hand.translate(0.054, -0.03, 0.04);
  return hand;
}

/**
 * A fist around the bow's grip, which runs up and down through the origin. The hand holds
 * the lower half of the grip, so the arrow rests on top of it.
 */
function grippingHand(): BufferGeometry {
  const hand = merge([...handBody(1.4, [-0.016, 0.034, -0.012]), ...fingers(1.7, 0.05)]);
  hand.translate(0.035, -0.04, 0);
  return hand;
}
