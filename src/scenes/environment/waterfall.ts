import {
  CanvasTexture,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  type Vector3,
} from 'three';
import { ENVIRONMENT_COLORS } from './colors';

const WIDTH = 3.6;
const HEIGHT = 30;
const SPEED = 0.35;

/**
 * A sheet of falling water, `width` by `height`, with streaks that move down. It is opaque at
 * the top and fades out from `fade[0]` to `fade[1]` of the way down (0 top, 1 bottom).
 */
export function createWaterSheet(width: number, height: number, fade: [number, number]) {
  const streaks = streakTexture(height / HEIGHT);
  const material = new MeshBasicMaterial({
    color: ENVIRONMENT_COLORS.water,
    map: streaks,
    alphaMap: fadeTexture(fade),
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
  return {
    mesh: new Mesh(new PlaneGeometry(width, height), material),
    update: (seconds: number) => {
      streaks.offset.y = (seconds * SPEED) % 1;
    },
  };
}

/** Water falling from the edge of an island towards the player, fading out halfway down. */
export function createWaterfall(islandCenter: Vector3, islandRadius: number) {
  const { mesh, update } = createWaterSheet(WIDTH, HEIGHT, [0.45, 0.8]);
  mesh.name = 'waterfall';
  const toPlayer = Math.atan2(-islandCenter.x, -islandCenter.z);
  mesh.position.set(
    islandCenter.x + Math.sin(toPlayer) * islandRadius * 1.04,
    islandCenter.y + 0.3 - HEIGHT / 2,
    islandCenter.z + Math.cos(toPlayer) * islandRadius * 1.04,
  );
  mesh.rotation.y = toPlayer;
  return { mesh, update };
}

/** `length` repeats the stripes, so a taller sheet keeps streaks of the same size. */
function streakTexture(length: number): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  if (context) {
    context.fillStyle = '#9fd3f5';
    context.fillRect(0, 0, 64, 128);
    // Fixed stripes (no randomness), so the waterfall looks the same every time.
    for (let i = 0; i < 18; i++) {
      const x = (i * 37) % 64;
      const y = (i * 53) % 128;
      context.fillStyle = i % 3 === 0 ? '#ffffff' : '#d8efff';
      context.fillRect(x, y, 3 + (i % 4), 30 + (i % 5) * 8);
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(1, 3 * length);
  return texture;
}

/** Opaque at the top, fading out between the two fractions of the height. */
function fadeTexture([from, to]: [number, number]): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  if (context) {
    const gradient = context.createLinearGradient(0, 0, 0, 64);
    gradient.addColorStop(0, '#f0f0f0');
    gradient.addColorStop(from, '#c8c8c8');
    gradient.addColorStop(to, '#000000');
    gradient.addColorStop(1, '#000000');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 4, 64);
  }
  return new CanvasTexture(canvas);
}
