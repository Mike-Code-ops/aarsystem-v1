import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { FONT_FAMILY, PALETTE } from './palette';

const PIXELS_PER_UNIT = 256;

export interface TextLine {
  readonly text: string;
  /** Font size as a fraction of the panel height. */
  readonly size: number;
}

export interface PanelStyle {
  readonly background: string;
  readonly border: string;
  readonly textColor: string;
}

export const DEFAULT_PANEL_STYLE: PanelStyle = {
  background: PALETTE.panel,
  border: PALETTE.panelBorder,
  textColor: PALETTE.text,
};

/** A flat panel inside the 3D scene whose text is drawn on a canvas texture. */
export class TextPanel {
  readonly mesh: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly canvas = document.createElement('canvas');
  private readonly texture: CanvasTexture;
  private lines: readonly TextLine[];
  private style: PanelStyle;

  constructor(
    width: number,
    height: number,
    lines: readonly TextLine[],
    style: PanelStyle = DEFAULT_PANEL_STYLE,
  ) {
    this.canvas.width = Math.round(width * PIXELS_PER_UNIT);
    this.canvas.height = Math.round(height * PIXELS_PER_UNIT);
    this.texture = new CanvasTexture(this.canvas);
    this.texture.colorSpace = SRGBColorSpace;
    this.mesh = new Mesh(
      new PlaneGeometry(width, height),
      new MeshBasicMaterial({ map: this.texture, transparent: true, toneMapped: false }),
    );
    this.lines = lines;
    this.style = style;
    this.draw();
  }

  setLines(lines: readonly TextLine[]): void {
    this.lines = lines;
    this.draw();
  }

  setStyle(style: PanelStyle): void {
    this.style = style;
    this.draw();
  }

  private draw(): void {
    const context = this.canvas.getContext('2d');
    if (!context) {
      return;
    }
    const { width, height } = this.canvas;
    const border = height * 0.04;
    context.clearRect(0, 0, width, height);
    context.beginPath();
    context.roundRect(border / 2, border / 2, width - border, height - border, height * 0.18);
    context.fillStyle = this.style.background;
    context.fill();
    context.lineWidth = border;
    context.strokeStyle = this.style.border;
    context.stroke();

    context.fillStyle = this.style.textColor;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    const rowHeight = height / this.lines.length;
    this.lines.forEach((line, index) => {
      context.font = `bold ${Math.round(line.size * height)}px ${FONT_FAMILY}`;
      context.fillText(line.text, width / 2, rowHeight * (index + 0.5), width - border * 4);
    });
    this.texture.needsUpdate = true;
  }
}
