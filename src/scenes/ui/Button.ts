import type { ShootTarget } from '../AimController';
import { PALETTE } from './palette';
import { TextPanel, type PanelStyle, type TextLine } from './TextPanel';

const BUTTON_STYLE: PanelStyle = {
  background: PALETTE.button,
  border: PALETTE.panel,
  textColor: PALETTE.text,
};

const HOVER_STYLE: PanelStyle = { ...BUTTON_STYLE, background: PALETTE.buttonHover };
const HOVER_SCALE = 1.06;

/** A text panel that lights up while aimed at and runs an action when shot. */
export function createButton(
  label: string | readonly TextLine[],
  width: number,
  height: number,
  onPress: () => void,
): { panel: TextPanel; target: ShootTarget } {
  const lines = typeof label === 'string' ? [{ text: label, size: 0.5 }] : label;
  const panel = new TextPanel(width, height, lines, BUTTON_STYLE);
  const target: ShootTarget = {
    hitObject: panel.mesh,
    onHoverChange: (hovered) => {
      panel.setStyle(hovered ? HOVER_STYLE : BUTTON_STYLE);
      panel.mesh.scale.setScalar(hovered ? HOVER_SCALE : 1);
    },
    onHit: onPress,
  };
  return { panel, target };
}
