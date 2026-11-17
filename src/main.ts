import { MouseInput } from './input/MouseInput';
import { SceneManager } from './scenes/SceneManager';
import { showWelcome } from './scenes/flow';
import { createCamera, createRenderer, fitToWindow } from './scenes/viewport';

const canvas = document.querySelector<HTMLCanvasElement>('#scene');
if (!canvas) {
  throw new Error('Canvas #scene not found');
}

const renderer = createRenderer(canvas);
const camera = createCamera();
fitToWindow(renderer, camera);

const scenes = new SceneManager(renderer, { camera, input: new MouseInput(canvas) });
showWelcome(scenes);

// setAnimationLoop instead of requestAnimationFrame: WebXR requires it.
renderer.setAnimationLoop(scenes.frame);
