import { DEFAULT_SETTINGS, type Settings, validateSettings } from './settings';

const STORAGE_KEY = 'aarsystem.settings.v1';

/** The part of localStorage the store needs, so tests can pass a fake. */
export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>;

/** What the scenes use to read and change the settings. */
export interface SettingsAccess {
  get(): Settings;
  set(settings: Settings): void;
  reset(): void;
}

/**
 * Keeps the settings on this device. Storage may be missing or fail (private mode, full,
 * blocked): then the game just goes on with the values in memory.
 */
export class SettingsStore implements SettingsAccess {
  private current: Settings;
  private readonly listeners = new Set<(settings: Settings) => void>();

  constructor(private readonly storage: KeyValueStorage | undefined) {
    this.current = this.load();
  }

  get(): Settings {
    return this.current;
  }

  set(settings: Settings): void {
    this.current = validateSettings(settings);
    this.save();
    this.listeners.forEach((listener) => listener(this.current));
  }

  reset(): void {
    this.set(DEFAULT_SETTINGS);
  }

  /** Calls the listener now and after every change. Returns a function to stop. */
  subscribe(listener: (settings: Settings) => void): () => void {
    this.listeners.add(listener);
    listener(this.current);
    return () => this.listeners.delete(listener);
  }

  private load(): Settings {
    try {
      const saved = this.storage?.getItem(STORAGE_KEY);
      return validateSettings(saved ? JSON.parse(saved) : undefined);
    } catch {
      return DEFAULT_SETTINGS;
    }
  }

  private save(): void {
    try {
      this.storage?.setItem(STORAGE_KEY, JSON.stringify(this.current));
    } catch {
      // Not saved this time; the settings still apply until the page closes.
    }
  }
}

/** localStorage, or undefined where even reading it throws (some private modes). */
export function deviceStorage(): KeyValueStorage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}
