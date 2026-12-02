import { describe, expect, it } from 'vitest';
import {
  detectModality,
  mustEnterVrToPlay,
  screenModality,
  type DeviceCapabilities,
} from './modality';

const PHONE: DeviceCapabilities = { hasTouch: true, finePointer: false, immersiveVr: false };
const DESKTOP: DeviceCapabilities = { hasTouch: false, finePointer: true, immersiveVr: false };
const TOUCH_LAPTOP: DeviceCapabilities = { hasTouch: true, finePointer: true, immersiveVr: false };
const UNKNOWN: DeviceCapabilities = { hasTouch: false, finePointer: false, immersiveVr: false };

describe('detectModality', () => {
  it('uses touch on a phone or tablet: touch screen and coarse pointer', () => {
    expect(detectModality(PHONE)).toBe('touch');
  });

  it('uses the mouse on a desktop without touch', () => {
    expect(detectModality(DESKTOP)).toBe('mouse');
  });

  it('keeps the mouse on a laptop with a touch screen', () => {
    expect(detectModality(TOUCH_LAPTOP)).toBe('mouse');
  });

  it('falls back to the mouse when nothing is known', () => {
    expect(detectModality(UNKNOWN)).toBe('mouse');
  });

  it('uses xr whenever immersive VR is supported, whatever the pointer looks like', () => {
    expect(detectModality({ ...DESKTOP, immersiveVr: true })).toBe('xr');
    expect(detectModality({ ...PHONE, immersiveVr: true })).toBe('xr');
    expect(detectModality({ ...UNKNOWN, immersiveVr: true })).toBe('xr');
  });

  it('does not use xr without immersive VR support', () => {
    for (const capabilities of [PHONE, DESKTOP, TOUCH_LAPTOP, UNKNOWN]) {
      expect(detectModality(capabilities)).not.toBe('xr');
    }
  });

  it('lets ?input= force touch or mouse for testing, even with VR', () => {
    expect(detectModality({ ...DESKTOP, override: 'touch' })).toBe('touch');
    expect(detectModality({ ...PHONE, override: 'mouse' })).toBe('mouse');
    expect(detectModality({ ...DESKTOP, immersiveVr: true, override: 'mouse' })).toBe('mouse');
  });

  it('ignores unknown overrides, and xr cannot be forced', () => {
    expect(detectModality({ ...PHONE, override: 'joystick' })).toBe('touch');
    expect(detectModality({ ...DESKTOP, override: 'xr' })).toBe('mouse');
    expect(detectModality({ ...DESKTOP, immersiveVr: true, override: 'xr' })).toBe('xr');
    expect(detectModality({ ...PHONE, override: null })).toBe('touch');
  });
});

describe('screenModality', () => {
  it('keeps the D5 rule on devices without VR', () => {
    expect(screenModality(PHONE)).toBe('touch');
    expect(screenModality(DESKTOP)).toBe('mouse');
    expect(screenModality(TOUCH_LAPTOP)).toBe('mouse');
    expect(screenModality(UNKNOWN)).toBe('mouse');
  });

  it('uses the pointer outside VR on a device with VR, even if it reports a touch screen', () => {
    // What the Quest browser reports: touch screen and coarse pointer, plus immersive VR.
    expect(screenModality({ ...PHONE, immersiveVr: true })).toBe('mouse');
    expect(screenModality({ ...DESKTOP, immersiveVr: true })).toBe('mouse');
    expect(screenModality({ ...TOUCH_LAPTOP, immersiveVr: true })).toBe('mouse');
  });

  it('respects ?input=, also on a device with VR', () => {
    expect(screenModality({ ...DESKTOP, override: 'touch' })).toBe('touch');
    expect(screenModality({ ...PHONE, immersiveVr: true, override: 'touch' })).toBe('touch');
  });
});

describe('mustEnterVrToPlay', () => {
  const QUEST: DeviceCapabilities = { ...PHONE, immersiveVr: true };

  it('blocks playing outside VR on a device with VR', () => {
    expect(mustEnterVrToPlay(QUEST, false)).toBe(true);
  });

  it('lets the child play once inside VR', () => {
    expect(mustEnterVrToPlay(QUEST, true)).toBe(false);
  });

  it('never blocks a phone or a computer without VR', () => {
    for (const capabilities of [PHONE, DESKTOP, TOUCH_LAPTOP, UNKNOWN]) {
      expect(mustEnterVrToPlay(capabilities, false)).toBe(false);
    }
  });

  it('can be turned off with ?input= for testing on a computer with a VR emulator', () => {
    expect(mustEnterVrToPlay({ ...DESKTOP, immersiveVr: true, override: 'mouse' }, false)).toBe(
      false,
    );
  });
});
