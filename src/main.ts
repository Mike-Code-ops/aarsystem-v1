import { AudioEngine } from './audio/AudioEngine';
import { InputSwitch } from './input/InputSwitch';
import { MouseInput } from './input/MouseInput';
import { TouchInput } from './input/TouchInput';
import { XRInput } from './input/XRInput';
import {
  detectModality,
  mustEnterVrToPlay,
  readCapabilities,
  screenModality,
} from './input/modality';
import type { AimInput } from './input/types';
import { FpsMeter } from './scenes/FpsMeter';
import { SceneManager } from './scenes/SceneManager';
import { ScreenFade } from './scenes/ScreenFade';
import { VrSession } from './scenes/VrSession';
import { createEnvironment } from './scenes/environment';
import { createFlow } from './scenes/flow';
import { createCamera, createPlayer, createRenderer, fitToWindow } from './scenes/viewport';

const canvas = document.querySelector<HTMLCanvasElement>('#scene');
if (!canvas) {
  throw new Error('Canvas #scene not found');
}

const renderer = createRenderer(canvas);
const camera = createCamera();
const player = createPlayer(camera);
const resize = fitToWindow(renderer, camera);

const audio = new AudioEngine();
audio.startOnFirstGesture();

const capabilities = await readCapabilities();
const onScreen = screenModality(capabilities);
const screenInput: AimInput =
  onScreen === 'touch' ? new TouchInput(canvas) : new MouseInput(canvas);

// With VR available, the screen input still works until the player enters VR.
let input = screenInput;
let vr: VrSession | undefined;
if (detectModality(capabilities) === 'xr') {
  const inputs = new InputSwitch(screenInput, new XRInput(renderer, player));
  input = inputs;
  vr = new VrSession({
    renderer,
    camera,
    player,
    onEnter: () => {
      inputs.useXr(true);
      audio.start();
    },
    onExit: () => {
      inputs.useXr(false);
      resize();
      // Outside VR the game cannot be played on this device, so it goes back to the notice.
      flow.showWelcome();
    },
  });
}

const phoneInPortrait = (): boolean =>
  onScreen === 'touch' && !renderer.xr.isPresenting && window.innerHeight > window.innerWidth;

// The scenery is built once here and shared by every scene (never freed on a change).
const scenes = new SceneManager({
  renderer,
  camera,
  player,
  input,
  backdrop: createEnvironment(),
  mustRotate: phoneInPortrait,
  mustEnterVr: () => mustEnterVrToPlay(capabilities, renderer.xr.isPresenting),
  fader: new ScreenFade(camera),
  sound: audio,
});
const debug = new URLSearchParams(window.location.search).get('debug');
// Nothing is saved before D7; with ?debug=session every ended session shows in the console.
const flow = createFlow(scenes, {
  onSessionEnd: (session) => {
    if (debug === 'session') {
      console.info('Session ended', session);
    }
  },
});
flow.showWelcome();

const fps = debug === 'fps' ? new FpsMeter(camera) : undefined;

// setAnimationLoop instead of requestAnimationFrame: WebXR requires it.
renderer.setAnimationLoop((time, frame) => {
  vr?.update(frame);
  scenes.frame(time);
  fps?.tick(time);
});
