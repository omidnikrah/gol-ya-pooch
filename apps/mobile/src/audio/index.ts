import { setClipsMuted } from '@gol-ya-pooch/frontend/hooks/useSound';

import { useSettings } from '../settings';
import { EffectName, EFFECTS } from './effects';
import { createReverb } from './instruments';
import { renderMusic } from './music';

const MUSIC_VOLUME = 0.35;
const DUCKED_VOLUME = 0.08;
const EFFECTS_VOLUME = 0.7;

let context: AudioContext | null = null;
let effectsBus: GainNode;
let musicBus: GainNode;
let duckTimer: ReturnType<typeof setTimeout>;

const getMusicVolume = () => (useSettings.getState().music ? MUSIC_VOLUME : 0);

const fadeMusic = (volume: number) => {
  if (!context) return;
  musicBus.gain.setTargetAtTime(volume, context.currentTime, 0.15);
};

const start = () => {
  context = new AudioContext();

  // Overlapping effects must not clip on small phone speakers.
  const limiter = context.createDynamicsCompressor();
  limiter.threshold.value = -10;
  limiter.ratio.value = 12;
  limiter.connect(context.destination);

  effectsBus = context.createGain();
  effectsBus.gain.value = EFFECTS_VOLUME;
  const wet = context.createGain();
  wet.gain.value = 0.15;
  effectsBus.connect(limiter);
  effectsBus.connect(createReverb(context, 1.4)).connect(wet).connect(limiter);

  musicBus = context.createGain();
  musicBus.gain.value = 0;
  musicBus.connect(limiter);

  renderMusic()
    .then(({ buffer, loopSeconds }) => {
      if (!context) return;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = loopSeconds;
      source.loopEnd = loopSeconds * 2;
      source.connect(musicBus);
      source.start(0, loopSeconds);
      fadeMusic(getMusicVolume());
    })
    .catch((error) => console.error('Music failed to render', error));
};

const resume = () => {
  if (!context) start();
  if (context?.state !== 'running') context?.resume();
};

export const pauseAudio = () => {
  if (context?.state === 'running') void context.suspend();
};

export const resumeAudio = () => {
  if (!context || document.hidden) return;
  if (context.state !== 'running') void context.resume();
};

/** Browsers only allow sound after the first touch. */
export const setupAudio = () => {
  setClipsMuted(true);
  ['pointerup', 'keydown'].forEach((event) =>
    window.addEventListener(event, resume, { capture: true }),
  );
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseAudio();
    else resumeAudio();
  });
  useSettings.subscribe(() => fadeMusic(getMusicVolume()));
};

export const playEffect = (name: EffectName) => {
  if (context?.state !== 'running' || !useSettings.getState().effects) return;
  EFFECTS[name](context, effectsBus);
};

/** Steps the music back while a big moment plays. */
export const duckMusic = (milliseconds: number) => {
  if (!useSettings.getState().music) return;
  fadeMusic(DUCKED_VOLUME);
  clearTimeout(duckTimer);
  duckTimer = setTimeout(() => fadeMusic(getMusicVolume()), milliseconds);
};
