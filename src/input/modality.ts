/** How the player aims and shoots. "xr" means virtual reality is available (Quest). */
export type InputModality = 'mouse' | 'touch' | 'xr';
/** Input used on a normal screen, which also covers a headset browser outside VR. */
export type ScreenModality = Exclude<InputModality, 'xr'>;

export interface DeviceCapabilities {
  /** The device has a touch screen. */
  readonly hasTouch: boolean;
  /** The main pointer is precise (mouse or trackpad), not a finger. */
  readonly finePointer: boolean;
  /** navigator.xr.isSessionSupported('immersive-vr') answered yes. */
  readonly immersiveVr: boolean;
  /** Value of ?input= in the URL, to force a modality while testing. */
  readonly override?: string | null;
}

const FORCEABLE: readonly ScreenModality[] = ['mouse', 'touch'];

/** "xr" when the device can enter VR; otherwise the screen modality. */
export function detectModality(capabilities: DeviceCapabilities): InputModality {
  if (!isForced(capabilities) && capabilities.immersiveVr) {
    return 'xr';
  }
  return screenModality(capabilities);
}

/** Input outside VR. A device with VR (the Quest browser) always uses its pointer. */
export function screenModality(capabilities: DeviceCapabilities): ScreenModality {
  const forced = FORCEABLE.find((modality) => modality === capabilities.override);
  if (forced) {
    return forced;
  }
  // The Quest browser reports its controller rays as touch, but the joystick is useless there.
  if (capabilities.immersiveVr) {
    return 'mouse';
  }
  // A laptop with a touch screen still has a fine pointer, so it keeps the mouse.
  if (capabilities.hasTouch && !capabilities.finePointer) {
    return 'touch';
  }
  return 'mouse';
}

function isForced(capabilities: DeviceCapabilities): boolean {
  return FORCEABLE.some((modality) => modality === capabilities.override);
}

/**
 * On a device with VR (Meta Quest) the game is only played inside VR: outside it the
 * welcome shows a notice instead of the difficulties. ?input= turns the rule off for tests.
 */
export function mustEnterVrToPlay(capabilities: DeviceCapabilities, inVr: boolean): boolean {
  return detectModality(capabilities) === 'xr' && !inVr;
}

/** Reads the capabilities of the current browser. Asks WebXR, so it is asynchronous. */
export async function readCapabilities(): Promise<DeviceCapabilities> {
  return {
    hasTouch: navigator.maxTouchPoints > 0,
    finePointer: window.matchMedia('(pointer: fine)').matches,
    immersiveVr: await supportsImmersiveVr(),
    override: new URLSearchParams(window.location.search).get('input'),
  };
}

async function supportsImmersiveVr(): Promise<boolean> {
  try {
    // navigator.xr only exists in secure contexts (https or localhost) on WebXR browsers.
    return (await navigator.xr?.isSessionSupported('immersive-vr')) ?? false;
  } catch {
    return false;
  }
}
