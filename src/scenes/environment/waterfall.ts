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
 * Water falling from the edge of an island towards the player, fading out halfway down.
 * The streaks move by shifting the texture every frame.
 */
export function createWaterfall(islandCenter: Vector3, islandRadius: number) {
  const streaks = streakTexture();
  const material = new MeshBasicMaterial({
    color: ENVIRONMENT_COLORS.water,
    map: streaks,
    alphaMap: fadeTexture(),
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
  const mesh = new Mesh(new PlaneGeometry(WIDTH, HEIGHT), material);
  mesh.name = 'waterfall';
  const toPlayer = Math.atan2(-islandCenter.x, -islandCenter.z);
  mesh.position.set(
    islandCenter.x + Math.sin(toPlayer) * islandRadius * 1.04,
    islandCenter.y + 0.3 - HEIGHT / 2,
    islandCenter.z + Math.cos(toPlayer) * islandRadius * 1.04,
  );
  mesh.rotation.y = toPlayer;
  return {
    mesh,
    update: (seconds: number) => {
      streaks.offset.y = (seconds * SPEED) % 1;
    },
  };
}

function streakTexture(): CanvasTexture {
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
  texture.repeat.set(1, 3);
  return texture;
}

/** Opaque at the top, gone a bit past the middle. */
function fadeTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  if (context) {
    const gradient = context.createLinearGradient(0, 0, 0, 64);
    gradient.addColorStop(0, '#f0f0f0');
    gradient.addColorStop(0.45, '#c8c8c8');
    gradient.addColorStop(0.8, '#000000');
    gradient.addColorStop(1, '#000000');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 4, 64);
  }
  return new CanvasTexture(canvas);
}
