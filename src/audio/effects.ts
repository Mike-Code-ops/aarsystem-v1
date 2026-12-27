import { midiToFrequency } from './musicScore';
import { noise, tone, trill } from './synth';
import type { SoundName } from './types';

type Effect = (context: AudioContext, output: AudioNode, noiseBuffer: AudioBuffer) => void;

const note = midiToFrequency;

/**
 * Every effect, made with oscillators and noise (no files). Friendly and short; "almost" is
 * soft and neutral, never an error buzz.
 */
const EFFECTS: Record<SoundName, Effect> = {
  // Bowstring twang and the swish of the arrow.
  shoot: (context, output, buffer) => {
    const t = context.currentTime;
    tone(context, output, {
      type: 'triangle',
      frequency: 260,
      endFrequency: 120,
      start: t,
      duration: 0.14,
      volume: 0.35,
    });
    noise(context, output, buffer, {
      start: t,
      duration: 0.22,
      volume: 0.18,
      filter: 'bandpass',
      frequency: 2200,
      endFrequency: 700,
    });
  },
  // A soft wooden thud.
  hit: (context, output, buffer) => {
    const t = context.currentTime;
    tone(context, output, {
      frequency: 150,
      endFrequency: 70,
      start: t,
      duration: 0.16,
      volume: 0.5,
    });
    noise(context, output, buffer, {
      start: t,
      duration: 0.06,
      volume: 0.2,
      filter: 'lowpass',
      frequency: 1200,
    });
  },
  // Three rising bell notes (a major chord).
  correct: (context, output) => {
    const t = context.currentTime;
    [79, 83, 86].forEach((midi, index) => {
      const start = t + index * 0.09;
      tone(context, output, {
        type: 'triangle',
        frequency: note(midi),
        start,
        duration: 0.5,
        volume: 0.22,
      });
      tone(context, output, { frequency: note(midi + 12), start, duration: 0.35, volume: 0.06 });
    });
  },
  // Two soft, gentle notes: calm, not sad.
  almost: (context, output) => {
    const t = context.currentTime;
    tone(context, output, {
      frequency: note(67),
      start: t,
      duration: 0.3,
      volume: 0.16,
      attack: 0.03,
    });
    tone(context, output, {
      frequency: note(69),
      start: t + 0.16,
      duration: 0.4,
      volume: 0.16,
      attack: 0.03,
    });
  },
  click: (context, output) => {
    tone(context, output, {
      type: 'triangle',
      frequency: 880,
      start: context.currentTime,
      duration: 0.06,
      volume: 0.2,
    });
  },
  // Barely there: just a hint that something can be chosen.
  hover: (context, output) => {
    tone(context, output, {
      frequency: 1320,
      start: context.currentTime,
      duration: 0.04,
      volume: 0.035,
    });
  },
  // A referee's whistle, short and then long: the end of the time, cheerful like a game.
  whistle: (context, output, buffer) => {
    const t = context.currentTime;
    [
      { start: t, duration: 0.22 },
      { start: t + 0.32, duration: 0.75 },
    ].forEach(({ start, duration }) => {
      trill(context, output, {
        frequency: 2700,
        trillHz: 32,
        trillDepth: 160,
        start,
        duration,
        volume: 0.13,
      });
      noise(context, output, buffer, {
        start,
        duration,
        volume: 0.05,
        filter: 'bandpass',
        frequency: 2700,
        attack: 0.02,
      });
    });
  },
  transition: (context, output, buffer) => {
    noise(context, output, buffer, {
      start: context.currentTime,
      duration: 0.35,
      volume: 0.07,
      filter: 'lowpass',
      frequency: 400,
      endFrequency: 2000,
      attack: 0.08,
    });
  },
};

export function playEffect(
  name: SoundName,
  context: AudioContext,
  output: AudioNode,
  noiseBuffer: AudioBuffer,
): void {
  EFFECTS[name](context, output, noiseBuffer);
}
