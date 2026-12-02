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
import { FONT_FAMILY, PALETTE } from '../ui/palette';

const FACE_RADIUS = 0.6;
const FACE_HEIGHT = 1.6;
const POST_HEIGHT = 1.1;
const TEXTURE_SIZE = 512;
const HOVER_SCALE = 1.08;
const GLOW_SCALE = 1.1;
const RINGS = [PALETTE.ringOuter, PALETTE.ringLight, PALETTE.ringMid, PALETTE.ringCenter];

/** A target on a wooden post with a number in the center. */
export class ArcheryTarget {
  readonly group = new Group();
  readonly face: Mesh<CircleGeometry, MeshBasicMaterial>;
  private readonly canvas = document.createElement('canvas');
  private readonly texture: CanvasTexture;
  private readonly halo: Mesh<RingGeometry, MeshBasicMaterial>;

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

  setNumber(value: number): void {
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
    context.font = `bold ${Math.round(TEXTURE_SIZE * 0.26)}px ${FONT_FAMILY}`;
    context.fillText(String(value), center, center + TEXTURE_SIZE * 0.01);
    this.texture.needsUpdate = true;
  }

  setHovered(hovered: boolean): void {
    this.face.scale.setScalar(hovered ? HOVER_SCALE : 1);
  }

  /** Green glow that marks the correct answer during the feedback. */
  setGlowing(glowing: boolean): void {
    this.halo.visible = glowing;
    this.face.scale.setScalar(glowing ? GLOW_SCALE : 1);
  }
}
