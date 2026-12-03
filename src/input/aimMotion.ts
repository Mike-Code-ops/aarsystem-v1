/** A point or a direction in normalized screen coordinates: x and y go from -1 to 1, y up. */
export interface ScreenVector {
  readonly x: number;
  readonly y: number;
}

/** Default screen heights the reticle travels per second with the joystick fully pushed. */
export const AIM_SPEED = 1.2;
/** Joystick tilt below this is ignored, so a resting thumb does not move the reticle. */
export const DEAD_ZONE = 0.12;
/** Keeps the reticle slightly inside the screen edges. */
export const SCREEN_LIMIT = 0.97;

/**
 * Moves the reticle with the joystick. stick is the joystick tilt (length up to 1); aspect
 * is width / height, used so the reticle moves at the same visual speed on both axes;
 * speed is in screen heights per second at full push.
 */
export function moveAim(
  position: ScreenVector,
  stick: ScreenVector,
  deltaSeconds: number,
  aspect: number,
  speed = AIM_SPEED,
): ScreenVector {
  const length = Math.hypot(stick.x, stick.y);
  if (length <= DEAD_ZONE || deltaSeconds <= 0) {
    return clampToScreen(position);
  }
  // Rescale so the tilt grows from 0 at the dead zone edge up to 1 at full push.
  const strength = Math.min((length - DEAD_ZONE) / (1 - DEAD_ZONE), 1);
  const step = (speed * 2 * strength * deltaSeconds) / length;
  return clampToScreen({
    x: position.x + (stick.x * step) / aspect,
    y: position.y + stick.y * step,
  });
}

function clampToScreen({ x, y }: ScreenVector): ScreenVector {
  return { x: clamp(x), y: clamp(y) };
}

function clamp(value: number): number {
  return Math.max(-SCREEN_LIMIT, Math.min(SCREEN_LIMIT, value));
}
