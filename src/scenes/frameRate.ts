/** Counts frames and reports the average frame rate once per window of time. */
export class FrameRateCounter {
  private frames = 0;
  private windowStart?: number;

  constructor(private readonly windowMs = 500) {}

  /** Call once per frame with the frame time in ms. Returns fps when a window closes. */
  add(timeMs: number): number | undefined {
    if (this.windowStart === undefined) {
      this.windowStart = timeMs;
      return undefined;
    }
    this.frames++;
    const elapsed = timeMs - this.windowStart;
    if (elapsed < this.windowMs) {
      return undefined;
    }
    const fps = (this.frames * 1000) / elapsed;
    this.frames = 0;
    this.windowStart = timeMs;
    return fps;
  }
}
