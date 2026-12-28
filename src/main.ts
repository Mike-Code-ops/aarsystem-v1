import { Quaternion, Vector3 } from 'three';
import { AudioEngine } from './audio/AudioEngine';
import { ambienceEnabled } from './audio/ambience';
import { timeLimitFromSeconds } from './core/playTime';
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
import { AIM_SPEED_VALUES, VOLUME_CHANNELS, effectiveVolume } from './settings/settings';
import { SettingsStore, deviceStorage } from './settings/SettingsStore';
import { FpsMeter } from './scenes/FpsMeter';
import { SceneManager } from './scenes/SceneManager';
import { ScreenFade } from './scenes/ScreenFade';
import { VrSession } from './scenes/VrSession';
import { createEnvironment, waterSounds } from './scenes/environment';
import { createFlow } from './scenes/flow';
import { createCamera, createPlayer, createRenderer, fitToWindow } from './scenes/viewport';

const canvas = document.querySelector<HTMLCanvasElement>('#scene');
if (!canvas) {
  throw new Error('Canvas #scene not found');
}

const renderer = createRenderer(canvas);
const camera = createCamera();
const player = createPlayer(camera);
// Called every frame too, so a phone that turns never stays stretched.
const resize = fitToWindow(renderer, camera);

const params = new URLSearchParams(window.location.search);
// The scenery is built once here and shared by every scene (never freed on a change).
const backdrop = createEnvironment();
// ?ambiente=0 silences the water and the birds, to test.
const audio = new AudioEngine({
  ambience: ambienceEnabled(window.location.search) ? { waters: waterSounds() } : undefined,
});
audio.startOnFirstGesture();

const capabilities = await readCapabilities();
const onScreen = screenModality(capabilities);
const touchInput = onScreen === 'touch' ? new TouchInput(canvas) : undefined;
const screenInput: AimInput = touchInput ?? new MouseInput(canvas);
let xrInput: XRInput | undefined;

// With VR available, the screen input still works until the player enters VR.
let input = screenInput;
let vr: VrSession | undefined;
if (detectModality(capabilities) === 'xr') {
  xrInput = new XRInput(renderer, player);
  const inputs = new InputSwitch(screenInput, xrInput);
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

const debug = params.get('debug');
const fps = new FpsMeter(camera);

// Settings are kept on this device and applied right away whenever they change.
const settings = new SettingsStore(deviceStorage());
settings.subscribe((current) => {
  VOLUME_CHANNELS.forEach((channel) => audio.setVolume(channel, effectiveVolume(current, channel)));
  xrInput?.setMainHand(current.mainHand);
  touchInput?.setSpeed(AIM_SPEED_VALUES[current.aimSpeed]);
  fps.setVisible(debug === 'fps' || current.showFps);
});

const phoneInPortrait = (): boolean =>
  onScreen === 'touch' && !renderer.xr.isPresenting && window.innerHeight > window.innerWidth;

const scenes = new SceneManager({
  renderer,
  camera,
  player,
  input,
  backdrop,
  mustRotate: phoneInPortrait,
  mustEnterVr: () => mustEnterVrToPlay(capabilities, renderer.xr.isPresenting),
  fader: new ScreenFade(camera),
  sound: audio,
  settings,
  modality: () => (renderer.xr.isPresenting ? 'xr' : onScreen),
  // Desktop and phone always shoot the simple way; in VR the setting decides (bow by default).
  shootingMode: () =>
    renderer.xr.isPresenting && settings.get().vrShooting === 'immersive' ? 'immersive' : 'simple',
  vrHands: xrInput,
});
// Nothing is saved before D7; with ?debug=session every ended session shows in the console
// and the game shows the play time left. ?limite=<seconds> shortens the 10 minutes, to test.
const flow = createFlow(scenes, {
  timeLimitMs: timeLimitFromSeconds(params.get('limite')),
  showTimeLeft: debug === 'session',
  onSessionEnd: (session) => {
    if (debug === 'session') {
      console.info('Session ended', session);
    }
  },
});
flow.showWelcome();

const headTurn = new Quaternion();
const listener = { position: new Vector3(), forward: new Vector3(), up: new Vector3() };

// setAnimationLoop instead of requestAnimationFrame: WebXR requires it.
renderer.setAnimationLoop((time, frame) => {
  resize();
  vr?.update(frame);
  xrInput?.update();
  scenes.frame(time);
  // The water and the birds are heard from where the head is and where it looks.
  camera.getWorldPosition(listener.position);
  camera.getWorldDirection(listener.forward);
  listener.up.set(0, 1, 0).applyQuaternion(camera.getWorldQuaternion(headTurn));
  audio.moveListener(listener);
  fps.tick(time);
});
