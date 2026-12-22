import { noise, pluck, tone } from './instruments';
import { getShurFrequency } from './music';

type Play = (context: BaseAudioContext, output: AudioNode) => void;

const bell = (
  context: BaseAudioContext,
  output: AudioNode,
  frequency: number,
  at: number,
  gain: number,
) => {
  [1, 2.76, 5.4].forEach((partial, index) =>
    tone(context, output, {
      from: frequency * partial,
      at,
      duration: 1.1 / (index + 1),
      gain: gain / (index + 1) ** 1.5,
    }),
  );
};

const thump = (
  context: BaseAudioContext,
  output: AudioNode,
  at: number,
  gain = 0.8,
) => tone(context, output, { from: 85, to: 38, at, duration: 0.22, gain });

const brass = (
  context: BaseAudioContext,
  output: AudioNode,
  frequency: number,
  at: number,
  duration: number,
) =>
  [0.997, 1.003, 0.5].forEach((ratio) =>
    tone(context, output, {
      type: 'sawtooth',
      from: frequency * ratio,
      at,
      duration,
      gain: 0.13,
      attack: 0.03,
      cutoff: 2200,
    }),
  );

export const EFFECTS = {
  tap: (c, o) => {
    tone(c, o, { from: 620, to: 260, duration: 0.07, gain: 0.35 });
    noise(c, o, { from: 3200, duration: 0.025, gain: 0.2 });
  },
  select: (c, o) => {
    pluck(c, o, getShurFrequency(4), 0, 0.5, 0.5);
    pluck(c, o, getShurFrequency(7), 0.07, 0.5, 0.7);
  },
  deny: (c, o) => {
    tone(c, o, {
      type: 'square',
      from: 160,
      duration: 0.11,
      gain: 0.14,
      cutoff: 900,
    });
    tone(c, o, {
      type: 'square',
      from: 120,
      at: 0.13,
      duration: 0.18,
      gain: 0.14,
      cutoff: 900,
    });
  },
  whoosh: (c, o) =>
    noise(c, o, {
      from: 350,
      to: 2600,
      q: 0.8,
      duration: 0.35,
      gain: 0.35,
      attack: 0.15,
    }),
  join: (c, o) => {
    bell(c, o, 660, 0, 0.22);
    bell(c, o, 990, 0.12, 0.2);
  },
  ready: (c, o) => {
    thump(c, o, 0);
    [0, 2, 4].forEach((degree, i) =>
      pluck(c, o, getShurFrequency(degree), i * 0.06, 0.45),
    );
  },
  // Your hands are called, wake up!
  alert: (c, o) =>
    [4, 4, 7].forEach((degree, i) => {
      pluck(c, o, getShurFrequency(degree), i * 0.13, 0.6, 0.8);
      tone(c, o, {
        from: 150,
        to: 80,
        at: i * 0.13,
        duration: 0.15,
        gain: 0.4,
      });
    }),
  // Cloth and knuckles for as long as the hands move.
  shuffle: (c, o) => {
    for (let i = 0; i < 9; i++) {
      const at = i * 0.3;
      noise(c, o, {
        from: i % 2 ? 700 : 1500,
        to: i % 2 ? 1500 : 700,
        q: 0.7,
        at,
        duration: 0.26,
        gain: 0.24,
        attack: 0.1,
      });
      tone(c, o, {
        from: 210,
        to: 120,
        at: at + 0.12,
        duration: 0.08,
        gain: 0.2,
      });
    }
  },
  openHand: (c, o) => {
    noise(c, o, {
      from: 900,
      to: 3000,
      duration: 0.16,
      gain: 0.25,
      attack: 0.05,
    });
    tone(c, o, { from: 300, to: 520, at: 0.05, duration: 0.12, gain: 0.2 });
  },
  receive: (c, o) =>
    [7, 9, 11, 14].forEach((degree, i) =>
      bell(c, o, getShurFrequency(degree), i * 0.08, 0.14),
    ),
  countdown: (c, o) => {
    thump(c, o, 0, 0.7);
    bell(c, o, 520, 0, 0.16);
  },
  coinSpin: (c, o) => {
    for (let i = 0; i < 16; i++) {
      tone(c, o, {
        type: 'triangle',
        from: 2600 + (i % 2) * 500,
        at: i * 0.09,
        duration: 0.06,
        gain: 0.1,
      });
    }
  },
  coinLand: (c, o) => {
    [0, 0.12, 0.2, 0.25].forEach((at, i) =>
      bell(c, o, 1500, at, 0.2 / (i + 1)),
    );
    thump(c, o, 0);
  },
  suspense: (c, o) => {
    [0, 0.16, 0.5, 0.64].forEach((at, i) =>
      thump(c, o, at, i % 2 ? 0.6 : 0.95),
    );
    noise(c, o, {
      from: 250,
      to: 1800,
      duration: 0.9,
      gain: 0.16,
      attack: 0.8,
    });
  },
  gol: (c, o) => {
    thump(c, o, 0, 1);
    noise(c, o, { filter: 'highpass', from: 5000, duration: 1.1, gain: 0.14 });
    [0, 2, 4, 7, 9, 11].forEach((degree, i) =>
      pluck(c, o, getShurFrequency(degree + 7), i * 0.055, 0.5),
    );
    [293.66, 440, 587.33].forEach((frequency) =>
      brass(c, o, frequency, 0.05, 0.9),
    );
  },
  pooch: (c, o) => {
    thump(c, o, 0, 1);
    tone(c, o, {
      type: 'sawtooth',
      from: 220,
      to: 62,
      duration: 0.75,
      gain: 0.26,
      cutoff: 700,
    });
    noise(c, o, {
      filter: 'lowpass',
      from: 900,
      to: 120,
      duration: 0.5,
      gain: 0.3,
    });
  },
  victory: (c, o) => {
    [
      [293.66, 0],
      [293.66, 0.16],
      [293.66, 0.32],
      [440, 0.48],
      [392, 0.78],
      [440, 0.98],
      [587.33, 1.18],
    ].forEach(([frequency, at], i) => {
      brass(c, o, frequency, at, i === 6 ? 1.6 : 0.3);
      thump(c, o, at, 0.6);
    });
    noise(c, o, {
      filter: 'highpass',
      from: 4500,
      at: 1.18,
      duration: 1.8,
      gain: 0.16,
    });
    [7, 9, 11, 14].forEach((degree, i) =>
      bell(c, o, getShurFrequency(degree), 1.3 + i * 0.1, 0.12),
    );
  },
  defeat: (c, o) =>
    [4, 2, 1, 0].forEach((degree, i) => {
      pluck(c, o, getShurFrequency(degree), i * 0.34, 0.6);
      tone(c, o, {
        type: 'triangle',
        from: getShurFrequency(degree - 7),
        at: i * 0.34,
        duration: 0.5,
        gain: 0.3,
      });
    }),
} satisfies Record<string, Play>;

export type EffectName = keyof typeof EFFECTS;
