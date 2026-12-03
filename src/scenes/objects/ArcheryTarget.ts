import {
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  SRGBColorSpace,
} from 'three';
import { approach, bounce, popScale } from '../ui/motion';
import { FONT_FAMILY, PALETTE } from '../ui/palette';

const FACE_RADIUS = 0.6;
const FACE_HEIGHT = 1.6;
const POST_HEIGHT = 1.1;
const TEXTURE_SIZE = 512;
const HOVER_SCALE = 1.08;
const GLOW_SCALE = 1.1;
const SCALE_RATE = 14;
const RINGS = [PALETTE.ringOuter, PALETTE.ringLight, PALETTE.ringMid, PALETTE.ringCenter];

/**
 * A target on a wooden post with a number in the center. It pops up with each question,
 * grows smoothly while aimed at, glows green when it is the answer and jumps when hit
 * right. Call update(delta) every frame.
 */
export class ArcheryTarget {
  readonly group = new Group();
  readonly face: Mesh<CircleGeometry, MeshBasicMaterial>;
  private readonly canvas = document.createElement('canvas');
  private readonly texture: CanvasTexture;
  private readonly halo: Mesh<RingGeometry, MeshBasicMaterial>;
  private hovered = false;
  private glowing = false;
  private faceScale = 1;
  private appearElapsed = Infinity;
  private appearDelay = 0;
  private jumpElapsed = Infinity;

  constructor() {
    this.canvas.width = TEXTURE_SIZE;
    this.canvas.height = TEXTURE_SIZE;
    this.texture = new CanvasTexture(this.canvas);
    this.texture.colorSpace = SRGBColorSpace;

    const post = new Mesh(
      new CylinderGeometry(0.08, 0.12, POST_HEIGHT, 16),
      new MeshStandardMaterial({ color: PALETTE.wood }),
    );
    post.position.y = POST_HEIGHT / 2;

    this.face = new Mesh(
      new CircleGeometry(FACE_RADIUS, 48),
      new MeshBasicMaterial({ map: this.texture, toneMapped: false }),
    );
    this.face.position.y = FACE_HEIGHT;

    this.halo = new Mesh(
      new RingGeometry(FACE_RADIUS * 1.02, FACE_RADIUS * 1.4, 48),
      new MeshBasicMaterial({ color: PALETTE.success, toneMapped: false }),
    );
    this.halo.position.set(0, FACE_HEIGHT, -0.01);
    this.halo.visible = false;

    this.group.add(post, this.face, this.halo);
  }

  /** A number, or a short word for the tutorial target. */
  setNumber(value: number | string): void {
    const context = this.canvas.getContext('2d');
    if (!context) {
      return;
    }
    const center = TEXTURE_SIZE / 2;
    RINGS.forEach((color, index) => {
      context.beginPath();
      context.arc(center, center, center * (1 - index * 0.17), 0, Math.PI * 2);
      context.fillStyle = color;
      context.fill();
    });
    context.beginPath();
    context.arc(center, center, center * 0.4, 0, Math.PI * 2);
    context.fillStyle = PALETTE.panel;
    context.fill();

    context.fillStyle = PALETTE.text;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    const text = String(value);
    const size = TEXTURE_SIZE * 0.26 * Math.min(1, 3 / text.length);
    context.font = `bold ${Math.round(size)}px ${FONT_FAMILY}`;
    context.fillText(text, center, center + TEXTURE_SIZE * 0.01);
    this.texture.needsUpdate = true;
  }

  get isHovered(): boolean {
    return this.hovered;
  }

  setHovered(hovered: boolean): void {
    this.hovered = hovered;
  }

  /** Green glow that marks the correct answer during the feedback. */
  setGlowing(glowing: boolean): void {
    this.glowing = glowing;
    this.halo.visible = glowing;
  }

  /** Grows up from the ground after `delay` seconds, for each new question. */
  appear(delay: number): void {
    this.appearElapsed = 0;
    this.appearDelay = delay;
  }

  /** A happy jump when the arrow hits the right answer. */
  celebrate(): void {
    this.jumpElapsed = 0;
  }

  update(deltaSeconds: number): void {
    this.appearElapsed += deltaSeconds;
    this.jumpElapsed += deltaSeconds;
    this.group.scale.setScalar(popScale(this.appearElapsed, this.appearDelay));
    const target = this.glowing ? GLOW_SCALE : this.hovered ? HOVER_SCALE : 1;
    this.faceScale = approach(this.faceScale, target, SCALE_RATE, deltaSeconds);
    const jump = bounce(this.jumpElapsed);
    this.face.scale.setScalar(this.faceScale + jump * 0.4);
    this.halo.scale.setScalar(1 + jump * 0.4);
    this.face.position.y = FACE_HEIGHT + jump;
    this.halo.position.y = FACE_HEIGHT + jump;
  }
}
