import {
  ACESFilmicToneMapping,
  Group,
  PerspectiveCamera,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three';
import { type Size, drawingSize, sameSize } from './canvasSize';
import { BASE_VERTICAL_FOV, verticalFovFor } from './fieldOfView';

/** Eye height the play area is designed for; VR shifts the player to match it. */
export const EYE_HEIGHT = 1.6;
const TONE_MAPPING_EXPOSURE = 0.75;

export function createRenderer(canvas: HTMLCanvasElement): WebGLRenderer {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  // The Sky addon needs filmic tone mapping; the UI opts out so its colors stay exact.
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = TONE_MAPPING_EXPOSURE;
  return renderer;
}

/** First-person camera looking at the play area. In VR the headset sets its pose. */
// Far enough for the dragon, which flies beyond the mountains (up to ~225 m away).
const FAR_PLANE = 300;

export function createCamera(): PerspectiveCamera {
  const camera = new PerspectiveCamera(BASE_VERTICAL_FOV, 1, 0.1, FAR_PLANE);
  placeCamera(camera);
  return camera;
}

/** Puts the camera back at eye height looking at the play area (also after leaving VR). */
export function placeCamera(camera: PerspectiveCamera): void {
  camera.position.set(0, EYE_HEIGHT, 0);
  camera.lookAt(0, 2.2, -5);
}

/** The player: a group holding the camera, so VR can shift both without moving the scene. */
export function createPlayer(camera: PerspectiveCamera): Group {
  const player = new Group();
  player.add(camera);
  return player;
}

/**
 * Keeps the drawing size and the camera matching the canvas, and the whole play area in view
 * on narrow windows. Returns a function to call every frame: it checks the canvas size again,
 * because right after a phone turns the resize event can come with the old size.
 */
export function fitToWindow(renderer: WebGLRenderer, camera: PerspectiveCamera): () => void {
  let current: Size | undefined;
  const fit = (): void => {
    // While in VR the headset owns the size and projection.
    if (renderer.xr.isPresenting) {
      current = undefined;
      return;
    }
    const canvas = renderer.domElement;
    const size = drawingSize(
      { width: canvas.clientWidth, height: canvas.clientHeight },
      { width: window.innerWidth, height: window.innerHeight },
    );
    if (sameSize(current, size)) {
      return;
    }
    current = size;
    renderer.setSize(size.width, size.height, false);
    camera.aspect = size.width / size.height;
    camera.fov = verticalFovFor(camera.aspect);
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', fit);
  fit();
  return fit;
}
