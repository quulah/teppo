import { ROOT, midiToFreq } from './notes';
import { noise, tone, type PatternSet } from './synth';

const BPM = 120;
const BAR_STEPS = 16;
/** Steps of play until the tension is fully wound up. */
const RISE_STEPS = 256;

const BASS_ROOTS = [ROOT, ROOT, ROOT + 3, ROOT - 2];
const TOMS = new Set([0, 3, 6, 10, 12, 14]);
// Minor second and tritone above D4.
const STAB_INTERVALS = [1, 6];

export function createDanger(ctx: AudioContext, out: AudioNode): PatternSet {
  return {
    bpm: BPM,
    schedule(step, time) {
      const bar = Math.floor(step / BAR_STEPS);
      const s = step % BAR_STEPS;
      const tension = Math.min(1, step / RISE_STEPS);

      if (s % 2 === 0) {
        tone(ctx, out, {
          type: 'sawtooth',
          freq: midiToFreq(BASS_ROOTS[bar % BASS_ROOTS.length]),
          start: time,
          dur: 0.16,
          attack: 0.01,
          gain: 0.22,
          lowpass: 250 + 700 * tension,
          q: 4,
        });
      }
      if (TOMS.has(s)) {
        tone(ctx, out, {
          type: 'sine',
          freq: s === 14 ? 140 : 100,
          freqEnd: 45,
          start: time,
          dur: 0.28,
          gain: 0.45,
        });
        noise(ctx, out, {
          filter: 'lowpass',
          freq: 600,
          start: time,
          dur: 0.06,
          gain: 0.12,
        });
      }
      if (s % 2 === 1) {
        noise(ctx, out, {
          filter: 'highpass',
          freq: 6000,
          start: time,
          dur: 0.04,
          gain: 0.03 + 0.05 * tension,
        });
      }
      if (s === 0 && bar % 4 === 3 && Math.random() < 0.7) {
        const interval = STAB_INTERVALS[Math.floor(Math.random() * STAB_INTERVALS.length)];
        for (const note of [ROOT + 24, ROOT + 24 + interval]) {
          tone(ctx, out, {
            type: 'sawtooth',
            freq: midiToFreq(note),
            start: time,
            dur: 0.3,
            gain: 0.07,
            lowpass: 1600,
          });
        }
      }
    },
  };
}
