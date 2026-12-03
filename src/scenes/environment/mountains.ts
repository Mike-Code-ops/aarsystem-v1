import {
  type BufferGeometry,
  Color,
  ConeGeometry,
  Matrix4,
  Mesh,
  Quaternion,
  Vector3,
} from 'three';
import type { RandomFn } from '../../core/types';
import { ENVIRONMENT_COLORS } from './colors';
import { lowPolyMaterial, merge, paintFaces, roughen } from './lowPoly';
import { hazeAmount } from './motion';

const COUNT = 22;
const MIN_RADIUS = 125;
const MAX_RADIUS = 160;
const MIN_HEIGHT = 28;
const EXTRA_HEIGHT = 40;
/** Each peak sits a little into the ground, so its base never floats. */
const SUNK = 4;

/** The farthest a peak stands from the player, in meters. */
export const MOUNTAINS_MAX_DISTANCE = MAX_RADIUS;
/** The highest a peak can reach, in meters. */
export const MOUNTAINS_MAX_TOP = MIN_HEIGHT + EXTRA_HEIGHT - SUNK;

/** A ring of rocky, snow-capped peaks on the horizon, bluish with distance, all in one mesh. */
export function createMountains(random: RandomFn): Mesh {
  const rock = ENVIRONMENT_COLORS.mountain.map((hex) => new Color(hex));
  const snow = new Color(ENVIRONMENT_COLORS.snow);
  const haze = new Color(ENVIRONMENT_COLORS.haze);
  const pieces = Array.from({ length: COUNT }, (_, index) => {
    const height = MIN_HEIGHT + random() * EXTRA_HEIGHT;
    const radius = height * (0.7 + random() * 0.4);
    const peak = new ConeGeometry(radius, height, 6 + Math.floor(random() * 3), 3).toNonIndexed();
    roughen(peak, 0.12, 0.05, index * 3.1);
    const snowLine = height * (0.2 + random() * 0.1);
    paintFaces(peak, (x, y, z) =>
      y > snowLine ? snow : rock[Math.abs(Math.round(x * 0.3 + z * 0.2)) % rock.length],
    );
    // Even spacing with a little jitter, so the ring has no gaps or clumps.
    const angle = ((index + random() * 0.6) / COUNT) * Math.PI * 2;
    const distance = MIN_RADIUS + random() * (MAX_RADIUS - MIN_RADIUS);
    const matrix = new Matrix4().compose(
      new Vector3(Math.sin(angle) * distance, height / 2 - SUNK, -Math.cos(angle) * distance),
      new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), random() * Math.PI),
      new Vector3(1, 1, 1),
    );
    peak.applyMatrix4(matrix);
    blendColors(peak, haze, hazeAmount(distance));
    return peak;
  });
  const mountains = new Mesh(merge(pieces), lowPolyMaterial);
  mountains.name = 'mountains';
  return mountains;
}

/** Moves every vertex color part of the way to another color (here, the bluish haze). */
function blendColors(geometry: BufferGeometry, target: Color, amount: number): void {
  const colors = geometry.getAttribute('color');
  const color = new Color();
  for (let i = 0; i < colors.count; i++) {
    color.setRGB(colors.getX(i), colors.getY(i), colors.getZ(i)).lerp(target, amount);
    colors.setXYZ(i, color.r, color.g, color.b);
  }
}
