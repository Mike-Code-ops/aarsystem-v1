import type { ShootTarget } from '../AimController';
import { approach, popScale } from './motion';
import { PALETTE } from './palette';
import { TextPanel, type PanelStyle, type TextLine } from './TextPanel';

const BUTTON_STYLE: PanelStyle = {
  background: PALETTE.button,
  border: PALETTE.panel,
  textColor: PALETTE.text,
};

const HOVER_STYLE: PanelStyle = { ...BUTTON_STYLE, background: PALETTE.buttonHover };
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
  private hoverScale = 1;
  private elapsed = 0;

  constructor(
    label: string | readonly TextLine[],
    width: number,
    height: number,
    onPress: () => void,
    private readonly appearDelay = 0,
  ) {
    const lines = typeof label === 'string' ? [{ text: label, size: 0.5 }] : label;
    this.panel = new TextPanel(width, height, lines, BUTTON_STYLE);
    this.panel.mesh.scale.setScalar(popScale(0, appearDelay));
    this.target = {
      hitObject: this.panel.mesh,
      onHoverChange: (hovered) => {
        this.hovered = hovered;
        this.panel.setStyle(hovered ? HOVER_STYLE : BUTTON_STYLE);
      },
      onHit: onPress,
      hitSound: 'click',
    };
  }

  /** Plays the pop-in again, for buttons that show up later (like a confirmation). */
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
}

export function createButton(
  label: string | readonly TextLine[],
  width: number,
  height: number,
  onPress: () => void,
  appearDelay = 0,
): Button {
  return new Button(label, width, height, onPress, appearDelay);
}
