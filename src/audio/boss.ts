import { ROOT, midiToFreq, scaleNote } from './notes';
import { noise, tone, type PatternSet } from './synth';

const BPM = 140;
const STEP = 15 / BPM;
const BAR_STEPS = 16;
const SWEEP_STEPS = 128;
const DUCK_DEPTH = 0.2;

// 0 = rest; offbeat sixteenths between the kicks.
const BASS = [0, 0, 38, 38, 0, 0, 38, 0, 0, 0, 38, 38, 0, 0, 41, 36];
const ARP = [0, 2, 4, 2, 3, 2, 4, 6];
const ARP_SHIFTS = [0, 0, 3, 2];

export function createBoss(ctx: AudioContext, out: AudioNode): PatternSet {
  const pads = ctx.createGain();
  pads.connect(out);

  return {
    bpm: BPM,
    schedule(step, time) {
      const bar = Math.floor(step / BAR_STEPS);
      const s = step % BAR_STEPS;

      if (s % 4 === 0) {
        tone(ctx, out, {
          type: 'sine',
          freq: 160,
          freqEnd: 42,
          start: time,
          dur: 0.32,
          attack: 0.002,
          gain: 0.8,
        });
        pads.gain.setValueAtTime(DUCK_DEPTH, time);
        pads.gain.linearRampToValueAtTime(1, time + STEP * 3.5);
      }
      if (s % 4 === 2) {
        noise(ctx, out, {
          filter: 'highpass',
          freq: 7000,
          start: time,
          dur: 0.07,
          gain: 0.14,
        });
      } else if (s % 2 === 1) {
        noise(ctx, out, {
          filter: 'highpass',
          freq: 9000,
          start: time,
          dur: 0.03,
          gain: 0.035,
        });
      }
      if (s === 0) {
        for (const note of [50, 57, 62]) {
          tone(ctx, pads, {
            type: 'sawtooth',
            freq: midiToFreq(note),
            start: time,
            dur: BAR_STEPS * STEP + 0.2,
            attack: 0.05,
            release: 0.2,
            gain: 0.04,
            lowpass: 1200,
          });
        }
      }
      if (BASS[s]) {
        const sweep = 0.5 + 0.5 * Math.sin((step / SWEEP_STEPS) * Math.PI * 2);
        tone(ctx, out, {
          type: 'sawtooth',
          freq: midiToFreq(BASS[s]),
          start: time,
          dur: STEP * 1.6,
          attack: 0.005,
          gain: 0.26,
          lowpass: 250 + 1900 * sweep,
          q: 10,
        });
      }
      tone(ctx, out, {
        type: s % 8 < 4 ? 'square' : 'sawtooth',
        freq: midiToFreq(
          scaleNote(ROOT + 24, ARP[s % ARP.length] + ARP_SHIFTS[bar % ARP_SHIFTS.length]),
        ),
        start: time,
        dur: STEP * 0.9,
        attack: 0.003,
        gain: 0.05,
        lowpass: 3500,
      });
    },
  };
}
