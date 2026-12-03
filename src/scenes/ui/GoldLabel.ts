import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { drawGoldText, goldGradient } from './goldText';
import { FONT_FAMILY } from './palette';

const PIXELS_PER_UNIT = 256;

/**
 * Lines of text with no panel behind, in the gold and dark outline of the title. Used for
 * the line under the title on the welcome screen.
 */
export class GoldLabel {
  readonly mesh: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly canvas = document.createElement('canvas');
  private readonly texture: CanvasTexture;

  constructor(width: number, height: number, lines: readonly string[]) {
    this.canvas.width = Math.round(width * PIXELS_PER_UNIT);
    this.canvas.height = Math.round(height * PIXELS_PER_UNIT);
    this.texture = new CanvasTexture(this.canvas);
    this.texture.colorSpace = SRGBColorSpace;
    this.mesh = new Mesh(
      new PlaneGeometry(width, height),
      new MeshBasicMaterial({ map: this.texture, transparent: true, toneMapped: false }),
    );
    this.setLines(lines);
  }

  setLines(lines: readonly string[]): void {
    const context = this.canvas.getContext('2d');
    if (!context) {
      return;
    }
    const { width, height } = this.canvas;
    context.clearRect(0, 0, width, height);
    const row = height / lines.length;
    // Big enough to read over the sky, and smaller when there are two lines.
    const size = Math.min(row * 0.62, height * 0.5);
    context.font = `900 ${Math.round(size)}px ${FONT_FAMILY}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    lines.forEach((text, index) => {
      const y = row * (index + 0.5);
      const fill = goldGradient(context, y - size / 2, y + size / 2);
      drawGoldText(context, text, width / 2, y, size * 0.2, fill);
    });
    this.texture.needsUpdate = true;
  }
}
