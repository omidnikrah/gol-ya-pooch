import { createReverb, noise, pluck, tone } from './instruments';

const SAMPLE_RATE = 32000;
const EIGHTH = 0.21;
const BAR = EIGHTH * 6;
const TONIC = 293.66;

// Dastgah-e Shur, the second degree sits a quarter tone below a whole tone.
const SHUR_CENTS = [0, 150, 300, 500, 700, 800, 1000];

const REST = null;
const MELODY: (number | null)[][] = [
  [3, REST, 2, 1, REST, 0],
  [1, REST, REST, 0, REST, REST],
  [2, REST, 1, 0, REST, -1],
  [0, REST, REST, REST, REST, REST],
  [3, 3, 4, 3, REST, 2],
  [3, REST, 4, 5, REST, 4],
  [3, REST, 2, 1, REST, 2],
  [0, REST, REST, REST, -3, -1],
  [7, REST, 6, 5, REST, 4],
  [5, REST, REST, 4, REST, REST],
  [6, REST, 5, 4, REST, 3],
  [4, REST, REST, 3, REST, REST],
  [3, 4, 3, 2, REST, 1],
  [2, 3, 2, 1, REST, 0],
  [1, REST, -1, 0, REST, 1],
  [0, REST, REST, REST, REST, REST],
];

export const getShurFrequency = (degree: number) => {
  const step = ((degree % 7) + 7) % 7;
  const octave = Math.floor(degree / 7);
  return TONIC * 2 ** (octave + SHUR_CENTS[step] / 1200);
};

const schedulePass = (
  context: OfflineAudioContext,
  output: AudioNode,
  offset: number,
) => {
  MELODY.forEach((bar, barIndex) => {
    const barStart = offset + barIndex * BAR;

    bar.forEach((degree, index) => {
      if (degree === null) return;
      const at = barStart + index * EIGHTH;
      const frequency = getShurFrequency(degree);
      const nextNote = bar.findIndex((note, i) => i > index && note !== null);
      const held = (nextNote === -1 ? 6 : nextNote) - index;

      pluck(context, output, frequency, at, index === 0 ? 0.5 : 0.38);

      // Long notes are kept alive with a tremolo.
      if (held >= 3) {
        for (let i = 2; i < held * 4 - 1; i++) {
          pluck(context, output, frequency, at + (i * EIGHTH) / 4, 0.1, 0.5);
        }
      }
    });

    pluck(context, output, TONIC / 2, barStart, 0.4);
    pluck(
      context,
      output,
      getShurFrequency(barIndex % 4 === 2 ? -1 : -4),
      barStart + 3 * EIGHTH,
      0.22,
    );

    // Tombak: the deep "tom" and the crisp "bak".
    [0, 3].forEach((beat) =>
      tone(context, output, {
        from: 130,
        to: 62,
        at: barStart + beat * EIGHTH,
        duration: 0.28,
        gain: beat === 0 ? 0.5 : 0.3,
      }),
    );
    [2, 4, 5].forEach((beat) =>
      noise(context, output, {
        from: 2400,
        to: 1500,
        q: 2,
        at: barStart + beat * EIGHTH,
        duration: 0.07,
        gain: beat === 4 ? 0.16 : 0.09,
      }),
    );
  });
};

/** Renders the tune once, so playing it is as cheap as looping a file. */
export const renderMusic = async () => {
  const loopSeconds = BAR * MELODY.length;
  const context = new OfflineAudioContext(
    2,
    Math.ceil(loopSeconds * 2 * SAMPLE_RATE),
    SAMPLE_RATE,
  );
  const mix = context.createGain();
  mix.gain.value = 0.5;
  const reverb = createReverb(context, 2);
  const wet = context.createGain();
  wet.gain.value = 0.12;
  mix.connect(context.destination);
  mix.connect(reverb).connect(wet).connect(context.destination);

  // Only the second pass is looped, it already has the tail of the first one.
  schedulePass(context, mix, 0);
  schedulePass(context, mix, loopSeconds);

  return { buffer: await context.startRendering(), loopSeconds };
};
