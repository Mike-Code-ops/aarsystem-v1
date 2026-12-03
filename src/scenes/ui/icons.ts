import type { PanelDecoration } from './TextPanel';
import { PALETTE } from './palette';

const GEAR_TEETH = 8;

/** A gear (settings) icon drawn with canvas paths, centered in the panel. */
export const drawGear: PanelDecoration = (context, width, height) => {
  const cx = width / 2;
  const cy = height / 2;
  const outer = Math.min(width, height) * 0.34;
  const inner = outer * 0.76;
  context.beginPath();
  for (let i = 0; i < GEAR_TEETH * 2; i++) {
    const radius = i % 2 === 0 ? outer : inner;
    // Each tooth and gap spans half a step; two points per edge give square teeth.
    for (const offset of [-0.25, 0.25]) {
      const angle = ((i + 0.5 + offset) / (GEAR_TEETH * 2)) * Math.PI * 2;
      context.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    }
  }
  context.closePath();
  context.fillStyle = PALETTE.text;
  context.fill();
  context.beginPath();
  context.arc(cx, cy, outer * 0.36, 0, Math.PI * 2);
  context.fillStyle = PALETTE.button;
  context.fill();
};
