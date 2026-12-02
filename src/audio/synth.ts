/** Small Web Audio building blocks: a tone or a noise burst with a quick envelope. */

export interface ToneOptions {
  readonly type?: OscillatorType;
  readonly frequency: number;
  /** Frequency at the end, for a sweep. */
  readonly endFrequency?: number;
  readonly start: number;
  readonly duration: number;
  readonly volume: number;
  readonly attack?: number;
}

/** A note that starts quickly and fades out, like a pluck or a bell. */
export function tone(context: AudioContext, output: AudioNode, options: ToneOptions): void {
  const {
    type = 'sine',
    frequency,
    endFrequency,
    start,
    duration,
    volume,
    attack = 0.005,
  } = options;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (endFrequency) {
    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
  }
  envelope(gain.gain, start, attack, duration, volume);
  oscillator.connect(gain).connect(output);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.05);
}

export interface NoiseOptions {
  readonly start: number;
  readonly duration: number;
  readonly volume: number;
  readonly filter: BiquadFilterType;
  readonly frequency: number;
  readonly endFrequency?: number;
  readonly attack?: number;
}

/** Filtered noise: whooshes and soft thuds. */
export function noise(
  context: AudioContext,
  output: AudioNode,
  buffer: AudioBuffer,
  options: NoiseOptions,
): void {
  const { start, duration, volume, filter, frequency, endFrequency, attack = 0.005 } = options;
  const source = context.createBufferSource();
  source.buffer = buffer;
  const shape = context.createBiquadFilter();
  shape.type = filter;
  shape.frequency.setValueAtTime(frequency, start);
  if (endFrequency) {
    shape.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
  }
  const gain = context.createGain();
  envelope(gain.gain, start, attack, duration, volume);
  source.connect(shape).connect(gain).connect(output);
  source.start(start);
  source.stop(start + duration + 0.05);
}

/** One second of white noise, made once and reused by every noise sound. */
export function createNoiseBuffer(context: AudioContext): AudioBuffer {
  const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function envelope(
  param: AudioParam,
  start: number,
  attack: number,
  duration: number,
  volume: number,
): void {
  param.setValueAtTime(0.0001, start);
  param.exponentialRampToValueAtTime(volume, start + attack);
  param.exponentialRampToValueAtTime(0.0001, start + duration);
}
