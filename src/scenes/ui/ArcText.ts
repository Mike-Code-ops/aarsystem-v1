import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { drawGoldText, goldGradient } from './goldText';
import { FONT_FAMILY } from './palette';
import { arcLayout, floatOffset, glintPosition } from './titleMotion';

const PIXELS_PER_UNIT = 256;
/** Share of the width the letters may use, leaving room for the outline. */
const TEXT_SPAN = 0.92;

export interface ArcTextOptions {
  /** Font size as a share of the height; with several lines, each one gets smaller if needed. */
  readonly fontSize?: number;
  /** Radius of the arch in units of the width: larger is flatter. */
  readonly arch?: number;
}

/**
 * Gold text in a soft arch, like the game title: gold letters with a dark outline (readable
 * in VR), a golden glint that sweeps across now and then, and a slow float. The letters are
 * drawn only when the text changes; the glint is a shader effect.
 */
export class ArcText {
  readonly mesh: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly canvas = document.createElement('canvas');
  private readonly texture: CanvasTexture;
  private readonly glint = { value: -1 };
  private readonly baseY: number;
  private readonly fontSize: number;
  private readonly arch: number;

  constructor(
    lines: string | readonly string[],
    width: number,
    height: number,
    y: number,
    { fontSize = 0.42, arch = 2.2 }: ArcTextOptions = {},
  ) {
    this.fontSize = fontSize;
    this.arch = arch;
    this.canvas.width = Math.round(width * PIXELS_PER_UNIT);
    this.canvas.height = Math.round(height * PIXELS_PER_UNIT);
    this.texture = new CanvasTexture(this.canvas);
    this.texture.colorSpace = SRGBColorSpace;
    const material = new MeshBasicMaterial({
      map: this.texture,
      transparent: true,
      toneMapped: false,
    });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uGlint = this.glint;
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uGlint;')
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          float band = 1.0 - smoothstep(0.0, 0.09, abs(vMapUv.x - uGlint));
          diffuseColor.rgb += vec3(1.0, 0.93, 0.65) * band * 0.6 * diffuseColor.a;`,
        );
    };
    this.mesh = new Mesh(new PlaneGeometry(width, height), material);
    this.baseY = y;
    this.mesh.position.y = y;
    this.setLines(lines);
  }

  setLines(lines: string | readonly string[]): void {
    const context = this.canvas.getContext('2d');
    if (!context) {
      return;
    }
    const list = typeof lines === 'string' ? [lines] : lines;
    context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const row = this.canvas.height / list.length;
    list.forEach((text, index) => this.drawLine(context, text, row * index, row));
    this.texture.needsUpdate = true;
  }

  update(seconds: number): void {
    this.glint.value = glintPosition(seconds);
    this.mesh.position.y = this.baseY + floatOffset(seconds);
  }

  /** One line along its own arch, inside the row that starts at `top` and is `row` tall. */
  private drawLine(
    context: CanvasRenderingContext2D,
    text: string,
    top: number,
    row: number,
  ): void {
    const { width } = this.canvas;
    const letters = [...text];
    const fontFor = (size: number) => `900 ${Math.round(size)}px ${FONT_FAMILY}`;
    const wanted = Math.min(this.fontSize * this.canvas.height, row * 0.9);
    context.font = fontFor(wanted);
    const natural = letters.reduce((sum, letter) => sum + context.measureText(letter).width, 0);
    // Shrinks the letters if the line would not fit the width.
    const size = wanted * Math.min(1, (width * TEXT_SPAN) / natural);
    context.font = fontFor(size);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    const glyphs = arcLayout(
      letters.map((letter) => context.measureText(letter).width),
      width * this.arch,
    );
    const middle = top + row * 0.42;
    const gold = goldGradient(context, middle - size / 2, middle + size / 2);
    letters.forEach((letter, index) => {
      const { x, y, angle } = glyphs[index];
      context.save();
      context.translate(width / 2 + x, middle + y);
      context.rotate(angle);
      drawGoldText(context, letter, 0, 0, size * 0.17, gold);
      context.restore();
    });
  }
}
