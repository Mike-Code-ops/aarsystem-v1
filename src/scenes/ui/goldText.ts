import { PALETTE } from './palette';

/** Gold fill from light to deep, between two heights of the canvas. */
export function goldGradient(
  context: CanvasRenderingContext2D,
  top: number,
  bottom: number,
): CanvasGradient {
  const gold = context.createLinearGradient(0, top, 0, bottom);
  gold.addColorStop(0, '#ffe680');
  gold.addColorStop(0.5, PALETTE.button);
  gold.addColorStop(1, '#e8961c');
  return gold;
}

/** Text with a thick dark outline under a gold fill: readable over the sky, also in VR. */
export function drawGoldText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  outline: number,
  fill: CanvasGradient,
): void {
  context.lineJoin = 'round';
  context.lineWidth = outline;
  context.strokeStyle = PALETTE.text;
  context.strokeText(text, x, y);
  context.fillStyle = fill;
  context.fillText(text, x, y);
}
