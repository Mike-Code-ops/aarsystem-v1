import {
  type NoteEvent,
  type Voice,
  beatsToSeconds,
  midiToFrequency,
  musicNotes,
  notesInWindow,
} from './musicScore';
import { tone } from './synth';

const LOOKAHEAD_SECONDS = 0.4;
const TICK_MS = 100;
const START_DELAY = 0.1;

const VOICES: Record<Voice, { type: OscillatorType; volume: number; attack: number }> = {
  lead: { type: 'triangle', volume: 0.32, attack: 0.008 },
  bass: { type: 'sine', volume: 0.3, attack: 0.02 },
  drone: { type: 'sine', volume: 0.1, attack: 1.2 },
};

/**
 * Plays the looping tune. A timer looks a little ahead and books the next notes on the
 * audio clock, so the rhythm stays exact even if a frame takes longer.
 */
export class MusicPlayer {
  private readonly notes = musicNotes();
  private timer?: ReturnType<typeof setInterval>;
  private startTime = 0;
  private scheduledUntil = 0;

  constructor(
    private readonly context: AudioContext,
    private readonly output: AudioNode,
  ) {}

  start(): void {
    if (this.timer) {
      return;
    }
    this.startTime = this.context.currentTime + START_DELAY;
    this.scheduledUntil = 0;
    this.schedule();
    this.timer = setInterval(() => this.schedule(), TICK_MS);
  }

  private schedule(): void {
    const elapsed = this.context.currentTime + LOOKAHEAD_SECONDS - this.startTime;
    const untilBeat = Math.max(0, elapsed / beatsToSeconds(1));
    for (const { note, at } of notesInWindow(this.notes, this.scheduledUntil, untilBeat)) {
      this.play(note, this.startTime + beatsToSeconds(at));
    }
    this.scheduledUntil = Math.max(this.scheduledUntil, untilBeat);
  }

  private play(note: NoteEvent, start: number): void {
    const voice = VOICES[note.voice];
    // Plucked voices ring a little past their written length; the drone holds it.
    const duration = beatsToSeconds(note.beats) * (note.voice === 'drone' ? 1 : 1.3);
    tone(this.context, this.output, {
      type: voice.type,
      frequency: midiToFrequency(note.midi),
      start,
      duration,
      volume: voice.volume,
      attack: voice.attack,
    });
  }
}
