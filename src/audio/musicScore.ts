/**
 * A short medieval-style tune in D dorian, 3/4 time: a lute-like melody over a plucked bass
 * and a soft drone. Two eight-bar phrases (A and B) make a 30-second loop, so it does not
 * repeat too often in a 10-minute session. Pure data and helpers, so they can be tested.
 */

export type Voice = 'lead' | 'bass' | 'drone';

export interface NoteEvent {
  readonly voice: Voice;
  /** Start, in beats from the beginning of the loop. */
  readonly beat: number;
  readonly beats: number;
  /** MIDI note number (60 is middle C). */
  readonly midi: number;
}

export const MUSIC_BPM = 96;
export const BEATS_PER_BAR = 3;
export const BARS_PER_LOOP = 16;
export const BEATS_PER_LOOP = BEATS_PER_BAR * BARS_PER_LOOP;
/** Pitch classes of D dorian: D E F G A B C. */
export const D_DORIAN = [2, 4, 5, 7, 9, 11, 0];

const D4 = 62;
const E4 = 64;
const F4 = 65;
const G4 = 67;
const A4 = 69;
const C5 = 72;
const D5 = 74;
const E5 = 76;

/** Melody, bar by bar, as [note, beats]. */
const MELODY: (readonly [number, number])[][] = [
  // A
  [
    [A4, 1],
    [D5, 1],
    [C5, 1],
  ],
  [
    [A4, 2],
    [G4, 1],
  ],
  [
    [F4, 1],
    [G4, 1],
    [A4, 1],
  ],
  [[D4, 3]],
  [
    [A4, 1],
    [C5, 1],
    [D5, 1],
  ],
  [
    [E5, 2],
    [D5, 1],
  ],
  [
    [C5, 1],
    [A4, 1],
    [G4, 1],
  ],
  [[A4, 3]],
  // B
  [
    [F4, 1],
    [A4, 1],
    [C5, 1],
  ],
  [
    [D5, 2],
    [C5, 1],
  ],
  [
    [A4, 1],
    [G4, 1],
    [F4, 1],
  ],
  [
    [E4, 2],
    [G4, 1],
  ],
  [
    [F4, 1],
    [E4, 1],
    [D4, 1],
  ],
  [
    [E4, 1],
    [F4, 1],
    [G4, 1],
  ],
  [
    [A4, 1.5],
    [G4, 0.5],
    [F4, 1],
  ],
  [[D4, 3]],
];

/** Root of each bar for the bass: it plays the root and then its fifth. */
const ROOTS = [50, 48, 53, 50, 53, 48, 48, 45, 53, 50, 53, 48, 50, 48, 53, 50];
const FIFTH = 7;
const DRONE_ROOT = 38;
const DRONE_BARS = 4;

export function musicNotes(): NoteEvent[] {
  const notes: NoteEvent[] = [];
  MELODY.forEach((bar, index) => {
    let beat = index * BEATS_PER_BAR;
    for (const [midi, beats] of bar) {
      notes.push({ voice: 'lead', beat, beats, midi });
      beat += beats;
    }
  });
  ROOTS.forEach((root, index) => {
    const beat = index * BEATS_PER_BAR;
    notes.push({ voice: 'bass', beat, beats: 2, midi: root });
    notes.push({ voice: 'bass', beat: beat + 2, beats: 1, midi: root + FIFTH });
  });
  for (let bar = 0; bar < BARS_PER_LOOP; bar += DRONE_BARS) {
    notes.push({
      voice: 'drone',
      beat: bar * BEATS_PER_BAR,
      beats: DRONE_BARS * BEATS_PER_BAR,
      midi: DRONE_ROOT,
    });
  }
  return notes;
}

export function midiToFrequency(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

export function beatsToSeconds(beats: number): number {
  return (beats * 60) / MUSIC_BPM;
}

/**
 * The notes that start in [fromBeat, toBeat), counting beats from the first time the loop
 * started, with their absolute start beat. Handles the jump from the end of the loop back
 * to the beginning.
 */
export function notesInWindow(
  notes: readonly NoteEvent[],
  fromBeat: number,
  toBeat: number,
): { note: NoteEvent; at: number }[] {
  const found: { note: NoteEvent; at: number }[] = [];
  const firstLoop = Math.floor(fromBeat / BEATS_PER_LOOP);
  const lastLoop = Math.floor(toBeat / BEATS_PER_LOOP);
  for (let loop = firstLoop; loop <= lastLoop; loop++) {
    for (const note of notes) {
      const at = loop * BEATS_PER_LOOP + note.beat;
      if (at >= fromBeat && at < toBeat) {
        found.push({ note, at });
      }
    }
  }
  return found.sort((a, b) => a.at - b.at);
}
