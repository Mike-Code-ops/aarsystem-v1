/**
 * How the player aims and shoots. "xr" is reserved for D6 (Quest controllers): it will be
 * detected with navigator.xr before the other two. Until then it is never returned.
 */
export type InputModality = 'mouse' | 'touch' | 'xr';

export interface DeviceCapabilities {
  /** The device has a touch screen. */
  readonly hasTouch: boolean;
  /** The main pointer is precise (mouse or trackpad), not a finger. */
  readonly finePointer: boolean;
  /** Value of ?input= in the URL, to force a modality while testing. */
  readonly override?: string | null;
}

const FORCEABLE: readonly InputModality[] = ['mouse', 'touch'];

export function detectModality(capabilities: DeviceCapabilities): InputModality {
  const forced = FORCEABLE.find((modality) => modality === capabilities.override);
  if (forced) {
    return forced;
  }
  // A laptop with a touch screen still has a fine pointer, so it keeps the mouse.
  if (capabilities.hasTouch && !capabilities.finePointer) {
    return 'touch';
  }
  return 'mouse';
}

/** Reads the capabilities of the current browser. */
export function readCapabilities(): DeviceCapabilities {
  return {
    hasTouch: navigator.maxTouchPoints > 0,
    finePointer: window.matchMedia('(pointer: fine)').matches,
    override: new URLSearchParams(window.location.search).get('input'),
  };
}
