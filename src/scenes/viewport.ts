import { PerspectiveCamera, SRGBColorSpace, WebGLRenderer } from 'three';
import { BASE_VERTICAL_FOV, verticalFovFor } from './fieldOfView';

const EYE_HEIGHT = 1.6;

export function createRenderer(canvas: HTMLCanvasElement): WebGLRenderer {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  return renderer;
}

/** First-person camera looking at the play area. In VR the headset sets its pose. */
export function createCamera(): PerspectiveCamera {
  const camera = new PerspectiveCamera(BASE_VERTICAL_FOV, 1, 0.1, 200);
  camera.position.set(0, EYE_HEIGHT, 0);
  camera.lookAt(0, 2.2, -5);
  return camera;
}

/** Keeps the canvas at window size and the whole play area in view on narrow windows. */
export function fitToWindow(renderer: WebGLRenderer, camera: PerspectiveCamera): void {
  const resize = (): void => {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.fov = verticalFovFor(camera.aspect);
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', resize);
  resize();
}
