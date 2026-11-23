import { MouseInput } from './input/MouseInput';
import { TouchInput } from './input/TouchInput';
import { detectModality, readCapabilities } from './input/modality';
import type { AimInput } from './input/types';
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

const modality = detectModality(readCapabilities());
// "xr" is never detected yet; D6 adds its input here.
const input: AimInput = modality === 'touch' ? new TouchInput(canvas) : new MouseInput(canvas);
const phoneInPortrait = (): boolean =>
  modality === 'touch' && window.innerHeight > window.innerWidth;

const scenes = new SceneManager(renderer, camera, input, phoneInPortrait);
showWelcome(scenes);

// setAnimationLoop instead of requestAnimationFrame: WebXR requires it.
renderer.setAnimationLoop(scenes.frame);
