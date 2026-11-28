import { noise, tone } from './synth';

const D_MAJOR = [293.66, 369.99, 440, 587.33, 739.99, 880, 1174.66];
const GURGLE = [260, 340, 300, 420, 360, 480];

export interface Echo {
  offset: number;
  gain: number;
}

/** The dry signal plus `count` decaying repeats, `spacing` seconds apart. */
export function echoes(count: number, spacing: number, decay: number): Echo[] {
  return Array.from({ length: count + 1 }, (_, i) => ({
    offset: i * spacing,
    gain: decay ** i,
  }));
}

/** Rising D major arpeggio with sparkling partials and echoes, then a shimmering chord. */
export function pearlEnding(ctx: AudioContext, dest: AudioNode, t: number): number {
  const step = 0.1;
  for (const echo of echoes(3, 0.21, 0.5)) {
    D_MAJOR.forEach((freq, i) => {
      const start = t + echo.offset + i * step;
      tone(ctx, dest, { type: 'triangle', freq, start, dur: 0.35, gain: 0.14 * echo.gain });
      tone(ctx, dest, { type: 'sine', freq: freq * 2, start, dur: 0.25, gain: 0.07 * echo.gain });
      tone(ctx, dest, {
        type: 'sine',
        freq: freq * 3.01,
        start,
        dur: 0.15,
        gain: 0.04 * echo.gain,
      });
    });
  }
  const chordStart = t + D_MAJOR.length * step + 0.1;
  for (const freq of [587.33, 739.99, 880, 1174.66]) {
    for (const detune of [-9, 9]) {
      tone(ctx, dest, {
        type: 'sine',
        freq,
        detune,
        start: chordStart,
        dur: 2.2,
        attack: 0.12,
        gain: 0.07,
      });
    }
  }
  tone(ctx, dest, { type: 'triangle', freq: 293.66, start: chordStart, dur: 2.2, gain: 0.1 });
  return 3.1;
}

/** Murloc gurgle, then a soft minor-to-major resolution. */
export function friendEnding(ctx: AudioContext, dest: AudioNode, t: number): number {
  GURGLE.forEach((freq, i) => {
    const start = t + i * 0.1;
    tone(ctx, dest, {
      type: 'sine',
      freq,
      freqEnd: freq * 2.2,
      start,
      dur: 0.08,
      attack: 0.01,
      gain: 0.18,
    });
    noise(ctx, dest, {
      filter: 'bandpass',
      freq: i % 2 ? 1500 : 700,
      freqEnd: i % 2 ? 700 : 1500,
      q: 5,
      start,
      dur: 0.08,
      attack: 0.01,
      gain: 0.12,
    });
  });
  const minor = t + 0.75;
  for (const freq of [246.94, 293.66, 369.99]) {
    tone(ctx, dest, { type: 'triangle', freq, start: minor, dur: 0.9, attack: 0.08, gain: 0.12 });
  }
  const major = t + 1.5;
  for (const freq of [293.66, 369.99, 440, 587.33]) {
    tone(ctx, dest, { type: 'triangle', freq, start: major, dur: 1.6, attack: 0.1, gain: 0.11 });
    tone(ctx, dest, {
      type: 'sine',
      freq: freq * 2,
      start: major,
      dur: 1.2,
      attack: 0.1,
      gain: 0.03,
    });
  }
  return 3.2;
}
