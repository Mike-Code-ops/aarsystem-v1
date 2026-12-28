import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import type { VrHand, VrHands } from '../../input/types';
import type { Hand } from '../../settings/settings';
import type { Point3 } from '../objects/arrowFlight';
import { type Disc, guidePoints, simulateFlight } from './ballistics';
import {
  BOW_AT_REST,
  type BowEvent,
  type BowState,
  MAX_DRAW_METERS,
  RELEASE_VIBRATION,
  STRING_REST_Z,
  drawVibration,
  launchSpeed,
  stepBow,
} from './bowMechanics';
import { BowModel } from './BowModel';
import { Glove, drawHandPose } from './Glove';
import { groundHeight } from '../environment/terrain';

const GUIDE_POINTS = 32;
const VIBRATION_EVERY = 0.1;

/** An arrow leaving the bow: where it starts and its velocity, in world space. */
export interface BowShot {
  readonly start: Point3;
  readonly velocity: Point3;
}

/**
 * The immersive bow in VR: it hangs from one hand and the other draws the string, like a
 * real archer (a right-handed child holds the bow in the left hand). While drawing it
 * vibrates and shows a faint guide with the curve the arrow will follow.
 */
export class BowRig {
  /** The faint aiming guide (the curve and a small dot at its end), in world space. */
  readonly guide = new Group();
  private readonly guideLine: Line;
  private readonly guideDot: Mesh<SphereGeometry, MeshBasicMaterial>;
  private readonly model = new BowModel();
  // Both hands are drawn as gloves: one always holds the grip, the other follows its controller.
  private readonly bowGlove = new Glove('grip');
  private readonly drawGlove = new Glove('open');
  private readonly guidePositions = new Float32BufferAttribute(
    new Float32Array(GUIDE_POINTS * 3),
    3,
  );
  private readonly guideMaterial = new LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    toneMapped: false,
  });
  private readonly local = new Vector3();
  private readonly worldStart = new Vector3();
  private readonly worldForward = new Vector3();
  private state: BowState = BOW_AT_REST;
  private active = false;
  private shown = true;
  private sinceVibration = 0;

  constructor(
    private readonly hands: VrHands,
    private readonly mainHand: () => Hand,
  ) {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', this.guidePositions);
    this.guideLine = new Line(geometry, this.guideMaterial);
    this.guideLine.frustumCulled = false;
    // Seen from behind the arrow the curve is short; the dot shows where it is going.
    this.guideDot = new Mesh(
      new SphereGeometry(0.05, 8, 6),
      new MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.6,
        toneMapped: false,
      }),
    );
    this.guide.add(this.guideLine, this.guideDot);
    this.guide.visible = false;
    this.model.object.add(this.bowGlove.object);
  }

  /** Hides the bow (and its arrow and guide) while a menu is open, and shows it again. */
  setShown(shown: boolean): void {
    this.shown = shown;
    if (!shown) {
      this.setActive(false);
      this.model.object.visible = false;
      this.drawGlove.object.visible = false;
    }
  }

  /** Whether the bow can be drawn now (only while a question waits for an answer). */
  setActive(active: boolean): void {
    this.active = active;
    if (!active) {
      this.state = BOW_AT_REST;
      this.model.setNock(STRING_REST_Z, false);
      this.guide.visible = false;
    }
  }

  /**
   * Call every frame with the things the arrow can hit. Returns what happened to the string
   * this frame and, when the arrow leaves, the shot.
   */
  update(deltaSeconds: number, discs: readonly Disc[]): { event?: BowEvent; shot?: BowShot } {
    const main = this.mainHand();
    const bowHand = this.hands.hand(main === 'right' ? 'left' : 'right');
    const drawHand = this.hands.hand(main);
    this.model.object.visible = this.shown && bowHand !== undefined;
    // The gloves are modelled as right hands; a right-handed child holds the bow in the left.
    this.bowGlove.setMirrored(main === 'right');
    this.drawGlove.setMirrored(main === 'left');
    if (!bowHand) {
      this.drawGlove.object.visible = false;
      return {};
    }
    if (this.model.object.parent !== bowHand.space) {
      bowHand.space.add(this.model.object);
    }
    if (!this.active || !drawHand) {
      this.placeDrawGlove(drawHand);
      return {};
    }
    bowHand.space.updateWorldMatrix(true, false);
    this.model.object.updateWorldMatrix(false, false);
    drawHand.space.getWorldPosition(this.local);
    this.model.object.worldToLocal(this.local);

    const { state, event } = stepBow(this.state, drawHand.pressed, this.local);
    const drawn = this.state;
    this.state = state;
    this.model.setNock(STRING_REST_Z + state.draw * MAX_DRAW_METERS, state.phase === 'drawing');
    this.placeDrawGlove(drawHand);
    this.vibrate(deltaSeconds, drawHand, bowHand, event);

    if (state.phase === 'drawing') {
      this.showGuide(this.shotFor(state.draw), discs);
    } else {
      this.guide.visible = false;
    }
    return event === 'fire' ? { event, shot: this.shotFor(drawn.draw) } : { event };
  }

  dispose(): void {
    this.bowGlove.dispose();
    this.drawGlove.dispose();
    this.model.dispose();
    this.guideLine.geometry.dispose();
    this.guideMaterial.dispose();
    this.guideDot.geometry.dispose();
    this.guideDot.material.dispose();
  }

  /**
   * The drawing glove follows its controller, open; while it holds the string it closes in a
   * pinch on the nock, so it goes back with the string and lets go with it.
   */
  private placeDrawGlove(drawHand: VrHand | undefined): void {
    const glove = this.drawGlove.object;
    glove.visible = this.model.object.visible && drawHand !== undefined;
    if (!drawHand) {
      return;
    }
    const pose = drawHandPose(this.state.phase);
    this.drawGlove.setPose(pose);
    const holder = pose === 'pinch' ? this.model.object : drawHand.space;
    if (glove.parent !== holder) {
      holder.add(glove);
    }
    const nockZ = STRING_REST_Z + this.state.draw * MAX_DRAW_METERS;
    glove.position.set(0, 0, pose === 'pinch' ? nockZ : 0);
  }

  /** The arrow leaves from its tip on the bow, along the bow's forward direction. */
  private shotFor(draw: number): BowShot {
    const nockZ = STRING_REST_Z + draw * MAX_DRAW_METERS;
    const bow = this.model.object;
    this.worldStart.set(0, 0, BowModel.tipZ(nockZ));
    bow.localToWorld(this.worldStart);
    bow.getWorldDirection(this.worldForward).negate();
    const speed = launchSpeed(draw);
    return {
      start: { x: this.worldStart.x, y: this.worldStart.y, z: this.worldStart.z },
      velocity: {
        x: this.worldForward.x * speed,
        y: this.worldForward.y * speed,
        z: this.worldForward.z * speed,
      },
    };
  }

  private showGuide({ start, velocity }: BowShot, discs: readonly Disc[]): void {
    const end = simulateFlight(start, velocity, discs, groundHeight);
    const points = guidePoints(start, velocity, end, GUIDE_POINTS);
    points.forEach(({ x, y, z }, index) => this.guidePositions.setXYZ(index, x, y, z));
    this.guidePositions.needsUpdate = true;
    const last = points[points.length - 1];
    this.guideDot.position.set(last.x, last.y, last.z);
    this.guide.visible = true;
  }

  private vibrate(deltaSeconds: number, drawHand: VrHand, bowHand: VrHand, event?: BowEvent): void {
    if (event === 'fire') {
      drawHand.pulse(RELEASE_VIBRATION, 80);
      bowHand.pulse(RELEASE_VIBRATION, 80);
      return;
    }
    if (this.state.phase !== 'drawing') {
      return;
    }
    this.sinceVibration += deltaSeconds;
    if (event === 'take' || this.sinceVibration >= VIBRATION_EVERY) {
      this.sinceVibration = 0;
      drawHand.pulse(drawVibration(this.state.draw), 60);
    }
  }
}
