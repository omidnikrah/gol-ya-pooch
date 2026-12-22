export interface IToneOptions {
  type?: OscillatorType;
  from: number;
  to?: number;
  at?: number;
  duration: number;
  gain?: number;
  attack?: number;
  cutoff?: number;
}

export interface INoiseOptions {
  filter?: BiquadFilterType;
  from: number;
  to?: number;
  q?: number;
  at?: number;
  duration: number;
  gain?: number;
  attack?: number;
}

const SILENCE = 0.0001;

const envelope = (
  context: BaseAudioContext,
  start: number,
  duration: number,
  gain: number,
  attack: number,
) => {
  const node = context.createGain();
  node.gain.setValueAtTime(SILENCE, start);
  node.gain.exponentialRampToValueAtTime(gain, start + attack);
  node.gain.exponentialRampToValueAtTime(SILENCE, start + duration);
  return node;
};

export const tone = (
  context: BaseAudioContext,
  output: AudioNode,
  {
    type = 'sine',
    from,
    to = from,
    at = 0,
    duration,
    gain = 0.3,
    attack = 0.005,
    cutoff,
  }: IToneOptions,
) => {
  const start = context.currentTime + at;
  const oscillator = context.createOscillator();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);

  const volume = envelope(context, start, duration, gain, attack);

  if (cutoff) {
    const lowpass = context.createBiquadFilter();
    lowpass.frequency.value = cutoff;
    oscillator.connect(lowpass).connect(volume);
  } else {
    oscillator.connect(volume);
  }

  volume.connect(output);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.05);
};

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

const getNoise = (context: BaseAudioContext) => {
  let buffer = noiseBuffers.get(context);
  if (!buffer) {
    buffer = context.createBuffer(
      1,
      context.sampleRate * 2,
      context.sampleRate,
    );
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noiseBuffers.set(context, buffer);
  }
  return buffer;
};

export const noise = (
  context: BaseAudioContext,
  output: AudioNode,
  {
    filter = 'bandpass',
    from,
    to = from,
    q = 1,
    at = 0,
    duration,
    gain = 0.3,
    attack = 0.005,
  }: INoiseOptions,
) => {
  const start = context.currentTime + at;
  const source = context.createBufferSource();
  source.buffer = getNoise(context);
  source.loop = true;

  const biquad = context.createBiquadFilter();
  biquad.type = filter;
  biquad.Q.value = q;
  biquad.frequency.setValueAtTime(from, start);
  biquad.frequency.exponentialRampToValueAtTime(to, start + duration);

  source
    .connect(biquad)
    .connect(envelope(context, start, duration, gain, attack))
    .connect(output);
  source.start(start, Math.random());
  source.stop(start + duration + 0.05);
};

const STRING_SECONDS = 1.8;
const strings = new WeakMap<BaseAudioContext, Map<number, AudioBuffer>>();

/** Karplus-Strong string, close to the hammered sound of a santur. */
const getString = (context: BaseAudioContext, frequency: number) => {
  const cache = strings.get(context) ?? new Map<number, AudioBuffer>();
  strings.set(context, cache);

  let buffer = cache.get(frequency);
  if (!buffer) {
    const { sampleRate } = context;
    const length = Math.floor(sampleRate * STRING_SECONDS);
    buffer = context.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    // The averaging filter below delays by half a sample.
    const period = sampleRate / frequency - 0.5;
    const whole = Math.floor(period);
    const fraction = period - whole;

    for (let i = 0; i < length; i++) {
      if (i <= whole + 1) {
        data[i] = (Math.random() * 2 - 1) * 0.6;
        continue;
      }
      const a = data[i - whole];
      const b = data[i - whole - 1];
      const c = i - whole - 2 >= 0 ? data[i - whole - 2] : 0;
      const current = a * (1 - fraction) + b * fraction;
      const previous = b * (1 - fraction) + c * fraction;
      data[i] = 0.996 * (current * 0.5 + previous * 0.5);
    }
    cache.set(frequency, buffer);
  }
  return buffer;
};

export const pluck = (
  context: BaseAudioContext,
  output: AudioNode,
  frequency: number,
  at = 0,
  gain = 0.3,
  duration = STRING_SECONDS,
) => {
  const start = context.currentTime + at;
  // Every santur note is a course of strings that are never quite in tune.
  [-3, 3].forEach((detune) => {
    const source = context.createBufferSource();
    source.buffer = getString(context, frequency);
    source.detune.value = detune;
    source
      .connect(envelope(context, start, duration, gain / 2, 0.002))
      .connect(output);
    source.start(start);
    source.stop(start + duration);
  });
};

export const createReverb = (context: BaseAudioContext, seconds: number) => {
  const reverb = context.createConvolver();
  const length = Math.floor(context.sampleRate * seconds);
  const impulse = context.createBuffer(2, length, context.sampleRate);

  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
    }
  }
  reverb.buffer = impulse;
  return reverb;
};
