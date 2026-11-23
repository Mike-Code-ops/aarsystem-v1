import { describe, expect, it } from 'vitest';
import { detectModality } from './modality';

describe('detectModality', () => {
  it('uses touch on a phone or tablet: touch screen and coarse pointer', () => {
    expect(detectModality({ hasTouch: true, finePointer: false })).toBe('touch');
  });

  it('uses the mouse on a desktop without touch', () => {
    expect(detectModality({ hasTouch: false, finePointer: true })).toBe('mouse');
  });

  it('keeps the mouse on a laptop with a touch screen', () => {
    expect(detectModality({ hasTouch: true, finePointer: true })).toBe('mouse');
  });

  it('falls back to the mouse when nothing is known', () => {
    expect(detectModality({ hasTouch: false, finePointer: false })).toBe('mouse');
  });

  it('lets ?input= force touch or mouse for testing', () => {
    expect(detectModality({ hasTouch: false, finePointer: true, override: 'touch' })).toBe('touch');
    expect(detectModality({ hasTouch: true, finePointer: false, override: 'mouse' })).toBe('mouse');
  });

  it('ignores unknown overrides, and xr cannot be forced until D6', () => {
    expect(detectModality({ hasTouch: true, finePointer: false, override: 'joystick' })).toBe(
      'touch',
    );
    expect(detectModality({ hasTouch: false, finePointer: true, override: 'xr' })).toBe('mouse');
    expect(detectModality({ hasTouch: true, finePointer: false, override: null })).toBe('touch');
  });
});
