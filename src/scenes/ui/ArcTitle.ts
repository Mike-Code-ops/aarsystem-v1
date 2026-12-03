import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { FONT_FAMILY, PALETTE } from './palette';
import { arcLayout, floatOffset, glintPosition } from './titleMotion';

const PIXELS_PER_UNIT = 256;
const FONT_SIZE = 0.42;
/** Radius of the arch in units of the title width: larger is flatter. */
const ARCH = 2.2;
/** Share of the width the letters may use, leaving room for the outline. */
const TEXT_SPAN = 0.92;

/**
 * The game title in a soft arch: gold letters with a dark outline (readable in VR), a golden
 * glint that sweeps across now and then, and a slow float. The letters are drawn once; the
 * glint is a shader effect, so nothing is redrawn every frame.
 */
export class ArcTitle {
  readonly mesh: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly glint = { value: -1 };
  private readonly baseY: number;

  constructor(text: string, width: number, height: number, y: number) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * PIXELS_PER_UNIT);
    canvas.height = Math.round(height * PIXELS_PER_UNIT);
    drawArc(canvas, text);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    const material = new MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false });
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
  }

  update(seconds: number): void {
    this.glint.value = glintPosition(seconds);
    this.mesh.position.y = this.baseY + floatOffset(seconds);
  }
}

function drawArc(canvas: HTMLCanvasElement, text: string): void {
  const context = canvas.getContext('2d');
  if (!context) {
    return;
  }
  const { width, height } = canvas;
  const letters = [...text];
  const fontFor = (size: number) => `900 ${Math.round(size)}px ${FONT_FAMILY}`;
  context.font = fontFor(FONT_SIZE * height);
  const natural = letters.reduce((sum, letter) => sum + context.measureText(letter).width, 0);
  // Shrinks the letters if the title would not fit the width.
  context.font = fontFor(FONT_SIZE * height * Math.min(1, (width * TEXT_SPAN) / natural));
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.lineJoin = 'round';
  const glyphs = arcLayout(
    letters.map((letter) => context.measureText(letter).width),
    width * ARCH,
  );
  const top = height * 0.42;
  const gold = context.createLinearGradient(0, top - height * 0.2, 0, top + height * 0.2);
  gold.addColorStop(0, '#ffe680');
  gold.addColorStop(0.5, PALETTE.button);
  gold.addColorStop(1, '#e8961c');
  letters.forEach((letter, index) => {
    const { x, y, angle } = glyphs[index];
    context.save();
    context.translate(width / 2 + x, top + y);
    context.rotate(angle);
    context.lineWidth = height * 0.07;
    context.strokeStyle = PALETTE.text;
    context.strokeText(letter, 0, 0);
    context.fillStyle = gold;
    context.fillText(letter, 0, 0);
    context.restore();
  });
}
