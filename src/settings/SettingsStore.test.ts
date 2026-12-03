import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, type Settings } from './settings';
import { type KeyValueStorage, SettingsStore } from './SettingsStore';

function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage & {
  data: Record<string, string>;
} {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value;
    },
  };
}

const LEFT_HANDED: Settings = { ...DEFAULT_SETTINGS, mainHand: 'left', showFps: true };

describe('SettingsStore', () => {
  it('starts with the defaults on a new device', () => {
    expect(new SettingsStore(memoryStorage()).get()).toEqual(DEFAULT_SETTINGS);
  });

  it('remembers the settings after a reload', () => {
    const storage = memoryStorage();
    new SettingsStore(storage).set(LEFT_HANDED);
    expect(new SettingsStore(storage).get()).toEqual(LEFT_HANDED);
  });

  it('uses the defaults when the saved data is corrupt', () => {
    const storage = memoryStorage({ 'aarsystem.settings.v1': '{not json' });
    expect(new SettingsStore(storage).get()).toEqual(DEFAULT_SETTINGS);
  });

  it('keeps working when the storage fails or does not exist', () => {
    const broken: KeyValueStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
    };
    const store = new SettingsStore(broken);
    expect(store.get()).toEqual(DEFAULT_SETTINGS);
    store.set(LEFT_HANDED);
    expect(store.get()).toEqual(LEFT_HANDED);
    const none = new SettingsStore(undefined);
    none.set(LEFT_HANDED);
    expect(none.get()).toEqual(LEFT_HANDED);
  });

  it('validates what it is given and goes back to the defaults on reset', () => {
    const store = new SettingsStore(memoryStorage());
    store.set({ ...DEFAULT_SETTINGS, volume: { master: 40, music: 2, effects: 2 } });
    expect(store.get().volume.master).toBe(10);
    store.reset();
    expect(store.get()).toEqual(DEFAULT_SETTINGS);
  });

  it('tells its listeners now and after every change, until they stop', () => {
    const store = new SettingsStore(memoryStorage());
    const seen: Settings[] = [];
    const stop = store.subscribe((settings) => seen.push(settings));
    store.set(LEFT_HANDED);
    stop();
    store.reset();
    expect(seen).toEqual([DEFAULT_SETTINGS, LEFT_HANDED]);
  });
});
