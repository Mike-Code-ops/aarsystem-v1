import type { ShootTarget } from '../AimController';
import { approach, popScale } from './motion';
import { PALETTE } from './palette';
import { type PanelDecoration, type PanelStyle, TextPanel, type TextLine } from './TextPanel';

const BUTTON_STYLE: PanelStyle = {
  background: PALETTE.button,
  border: PALETTE.panel,
  textColor: PALETTE.text,
};
const HOVER_STYLE: PanelStyle = { ...BUTTON_STYLE, background: PALETTE.buttonHover };
/** A chosen option in a group (for example "Derecha" in the settings). */
const SELECTED_STYLE: PanelStyle = {
  background: PALETTE.selected,
  border: PALETTE.panel,
  textColor: PALETTE.panel,
};
const HOVER_SCALE = 1.07;
const HOVER_RATE = 14;

/**
 * A text panel that pops in, grows smoothly and lights up while aimed at, and runs an
 * action when shot. Call update(delta) every frame.
 */
export class Button {
  readonly panel: TextPanel;
  readonly target: ShootTarget;
  private hovered = false;
  private selected = false;
  private hoverScale = 1;
  private elapsed = 0;
  private hoverListener?: (hovered: boolean) => void;

  constructor(
    label: string | readonly TextLine[],
    width: number,
    height: number,
    onPress: () => void,
    private readonly appearDelay = 0,
    decorate?: PanelDecoration,
  ) {
    this.panel = new TextPanel(width, height, toLines(label), BUTTON_STYLE, decorate);
    this.panel.mesh.scale.setScalar(popScale(0, appearDelay));
    this.target = {
      hitObject: this.panel.mesh,
      onHoverChange: (hovered) => {
        this.hovered = hovered;
        this.restyle();
        this.hoverListener?.(hovered);
      },
      onHit: onPress,
      hitSound: 'click',
    };
  }

  get isHovered(): boolean {
    return this.hovered;
  }

  setLabel(label: string | readonly TextLine[]): void {
    this.panel.setLines(toLines(label));
  }

  setSelected(selected: boolean): void {
    if (selected !== this.selected) {
      this.selected = selected;
      this.restyle();
    }
  }

  /** Lets a scene react while the reticle is on the button (for example, to show details). */
  onHoverChange(listener: (hovered: boolean) => void): void {
    this.hoverListener = listener;
  }

  /** Plays the pop-in again, for buttons that show up later (like a menu). */
  replayAppear(): void {
    this.elapsed = 0;
  }

  update(deltaSeconds: number): void {
    this.elapsed += deltaSeconds;
    this.hoverScale = approach(
      this.hoverScale,
      this.hovered ? HOVER_SCALE : 1,
      HOVER_RATE,
      deltaSeconds,
    );
    this.panel.mesh.scale.setScalar(popScale(this.elapsed, this.appearDelay) * this.hoverScale);
  }

  private restyle(): void {
    const base = this.selected ? SELECTED_STYLE : BUTTON_STYLE;
    this.panel.setStyle(this.hovered && !this.selected ? HOVER_STYLE : base);
  }
}

export function createButton(
  label: string | readonly TextLine[],
  width: number,
  height: number,
  onPress: () => void,
  appearDelay = 0,
  decorate?: PanelDecoration,
): Button {
  return new Button(label, width, height, onPress, appearDelay, decorate);
}

function toLines(label: string | readonly TextLine[]): readonly TextLine[] {
  return typeof label === 'string' ? [{ text: label, size: 0.5 }] : label;
}
