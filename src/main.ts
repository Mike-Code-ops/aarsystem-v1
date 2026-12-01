import { MouseInput } from './input/MouseInput';
import { TouchInput } from './input/TouchInput';
import { readCapabilities, screenModality } from './input/modality';
import type { AimInput } from './input/types';
import { SceneManager } from './scenes/SceneManager';
import { showWelcome } from './scenes/flow';
import { createCamera, createPlayer, createRenderer, fitToWindow } from './scenes/viewport';

const canvas = document.querySelector<HTMLCanvasElement>('#scene');
if (!canvas) {
  throw new Error('Canvas #scene not found');
}

const renderer = createRenderer(canvas);
const camera = createCamera();
const player = createPlayer(camera);
fitToWindow(renderer, camera);

const capabilities = await readCapabilities();
const onScreen = screenModality(capabilities);
const input: AimInput = onScreen === 'touch' ? new TouchInput(canvas) : new MouseInput(canvas);
const phoneInPortrait = (): boolean =>
  onScreen === 'touch' && window.innerHeight > window.innerWidth;

const scenes = new SceneManager({ renderer, camera, player, input, mustRotate: phoneInPortrait });
showWelcome(scenes);

// setAnimationLoop instead of requestAnimationFrame: WebXR requires it.
renderer.setAnimationLoop(scenes.frame);
