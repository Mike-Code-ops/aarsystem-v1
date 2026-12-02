import { describe, expect, it } from 'vitest';
import {
  BEATS_PER_BAR,
  BEATS_PER_LOOP,
  D_DORIAN,
  beatsToSeconds,
  midiToFrequency,
  musicNotes,
  notesInWindow,
} from './musicScore';

const notes = musicNotes();
const voice = (name: string) => notes.filter((note) => note.voice === name);

describe('musicNotes', () => {
  it('only uses notes of D dorian, so it sounds medieval', () => {
    for (const { midi } of notes) {
      expect(D_DORIAN).toContain(midi % 12);
    }
  });

  it('fills every bar of the melody exactly, and the loop ends where it should', () => {
    const lead = voice('lead');
    for (let bar = 0; bar < BEATS_PER_LOOP / BEATS_PER_BAR; bar++) {
      const inBar = lead.filter(({ beat }) => Math.floor(beat / BEATS_PER_BAR) === bar);
      expect(inBar.reduce((sum, note) => sum + note.beats, 0)).toBe(BEATS_PER_BAR);
    }
    for (const note of notes) {
      expect(note.beat + note.beats).toBeLessThanOrEqual(BEATS_PER_LOOP);
    }
  });

  it('never plays two notes at once in the same voice', () => {
    for (const name of ['lead', 'bass', 'drone']) {
      const sorted = voice(name).sort((a, b) => a.beat - b.beat);
      sorted.slice(1).forEach((note, index) => {
        expect(note.beat).toBeGreaterThanOrEqual(sorted[index].beat + sorted[index].beats);
      });
    }
  });

  it('stays in a calm range: no very low or very high notes', () => {
    for (const { midi } of notes) {
      expect(midi).toBeGreaterThanOrEqual(36);
      expect(midi).toBeLessThanOrEqual(80);
    }
  });

  it('lasts about half a minute, long enough not to tire in a 10-minute session', () => {
    expect(beatsToSeconds(BEATS_PER_LOOP)).toBeGreaterThanOrEqual(25);
    expect(beatsToSeconds(BEATS_PER_LOOP)).toBeLessThanOrEqual(40);
  });

  it('is the same every time', () => {
    expect(musicNotes()).toEqual(notes);
  });
});

describe('midiToFrequency', () => {
  it('gives 440 Hz for A4 and doubles every octave', () => {
    expect(midiToFrequency(69)).toBe(440);
    expect(midiToFrequency(81)).toBeCloseTo(880);
    expect(midiToFrequency(57)).toBeCloseTo(220);
  });
});

describe('notesInWindow', () => {
  it('finds the notes that start inside the window', () => {
    const found = notesInWindow(notes, 0, 3);
    expect(found.length).toBeGreaterThan(0);
    for (const { at } of found) {
      expect(at).toBeGreaterThanOrEqual(0);
      expect(at).toBeLessThan(3);
    }
  });

  it('wraps from the end of the loop back to the start', () => {
    const found = notesInWindow(notes, BEATS_PER_LOOP - 1, BEATS_PER_LOOP + 1);
    expect(found.some(({ at }) => at === BEATS_PER_LOOP)).toBe(true);
    expect(found.some(({ at }) => at < BEATS_PER_LOOP)).toBe(true);
  });

  it('schedules every note once per loop, with no gaps or repeats between windows', () => {
    const seen: number[] = [];
    for (let from = 0; from < BEATS_PER_LOOP * 2; from += 0.37) {
      seen.push(...notesInWindow(notes, from, from + 0.37).map(({ at }) => at));
    }
    expect(seen.filter((at) => at < BEATS_PER_LOOP * 2)).toHaveLength(notes.length * 2);
  });
});
