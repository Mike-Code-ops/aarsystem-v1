export interface Size {
  readonly width: number;
  readonly height: number;
}

/**
 * The size to draw at: the canvas as laid out on the page, or the window while the page has
 * no layout yet. Right after a phone turns, the window size can still be the old one; the
 * canvas size is checked again every frame, so the scene never stays stretched.
 */
export function drawingSize(canvas: Size, window: Size): Size {
  return canvas.width > 0 && canvas.height > 0 ? canvas : window;
}

export function sameSize(a: Size | undefined, b: Size): boolean {
  return a !== undefined && a.width === b.width && a.height === b.height;
}
