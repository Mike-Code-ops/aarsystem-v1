import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  MAX_VOLUME,
  effectiveVolume,
  stepVolume,
  toggleMute,
  validateSettings,
} from './settings';

describe('validateSettings', () => {
  it('gives the defaults for missing or corrupt data', () => {
    for (const raw of [undefined, null, 42, 'hola', [], true, {}]) {
      expect(validateSettings(raw)).toEqual(DEFAULT_SETTINGS);
    }
  });

  it('keeps valid values', () => {
    const custom = {
      volume: { master: 3, music: 0, effects: 10 },
      muted: { master: false, music: true, effects: false },
      mainHand: 'left',
      aimSpeed: 'fast',
      vrShooting: 'simple',
      showFps: true,
      showSessionTime: true,
    };
    expect(validateSettings(custom)).toEqual(custom);
  });

  it('brings volumes back into range and rounds them', () => {
    const settings = validateSettings({ volume: { master: 25, music: -4, effects: 6.6 } });
    expect(settings.volume).toEqual({ master: MAX_VOLUME, music: 0, effects: 7 });
  });

  it('replaces values of the wrong type or not allowed with the defaults', () => {
    const settings = validateSettings({
      volume: { master: '9', music: NaN, effects: Infinity },
      muted: { master: 'yes', music: 1 },
      mainHand: 'middle',
      aimSpeed: 3,
      vrShooting: 'laser',
      showFps: 'true',
      showSessionTime: 1,
    });
    expect(settings).toEqual(DEFAULT_SETTINGS);
  });

  it('fills in fields added later from the defaults', () => {
    expect(validateSettings({ mainHand: 'left' })).toEqual({
      ...DEFAULT_SETTINGS,
      mainHand: 'left',
    });
  });

  it('ignores extra fields, so nothing of the study can sneak in', () => {
    const settings = validateSettings({ questions: 5, feedbackSeconds: 0 });
    expect(Object.keys(settings).sort()).toEqual([
      'aimSpeed',
      'mainHand',
      'muted',
      'showFps',
      'showSessionTime',
      'volume',
      'vrShooting',
    ]);
  });
});

describe('session time on the results', () => {
  it('is off by default and settings saved before it existed load with it off', () => {
    expect(DEFAULT_SETTINGS.showSessionTime).toBe(false);
    const saved = {
      volume: { master: 5, music: 5, effects: 5 },
      muted: { master: false, music: false, effects: false },
      mainHand: 'left',
      aimSpeed: 'slow',
      vrShooting: 'simple',
      showFps: true,
    };
    expect(validateSettings(saved)).toEqual({ ...saved, showSessionTime: false });
  });

  it('keeps true or false and ignores anything else', () => {
    expect(validateSettings({ showSessionTime: true }).showSessionTime).toBe(true);
    expect(validateSettings({ showSessionTime: false }).showSessionTime).toBe(false);
    for (const value of ['true', 1, null, {}]) {
      expect(validateSettings({ showSessionTime: value }).showSessionTime).toBe(false);
    }
  });
});

describe('VR shooting mode', () => {
  it('is immersive by default and can be simple', () => {
    expect(DEFAULT_SETTINGS.vrShooting).toBe('immersive');
    expect(validateSettings({ vrShooting: 'simple' }).vrShooting).toBe('simple');
  });
});

describe('volume changes', () => {
  it('goes up and down one step, never outside 0..10', () => {
    let settings = DEFAULT_SETTINGS;
    for (let i = 0; i < 20; i++) settings = stepVolume(settings, 'music', 1);
    expect(settings.volume.music).toBe(MAX_VOLUME);
    for (let i = 0; i < 20; i++) settings = stepVolume(settings, 'music', -1);
    expect(settings.volume.music).toBe(0);
    expect(settings.volume.master).toBe(DEFAULT_SETTINGS.volume.master);
  });

  it('mutes and unmutes, and raising the volume unmutes', () => {
    const muted = toggleMute(DEFAULT_SETTINGS, 'effects');
    expect(effectiveVolume(muted, 'effects')).toBe(0);
    expect(toggleMute(muted, 'effects').muted.effects).toBe(false);
    expect(stepVolume(muted, 'effects', 1).muted.effects).toBe(false);
    expect(stepVolume(muted, 'effects', -1).muted.effects).toBe(true);
  });

  it('turns steps into a volume from 0 to 1', () => {
    expect(effectiveVolume(DEFAULT_SETTINGS, 'master')).toBe(0.8);
    expect(effectiveVolume(stepVolume(DEFAULT_SETTINGS, 'master', -8), 'master')).toBe(0);
  });
});
