import { ROOT, midiToFreq, scaleNote } from './notes';
import { noise, tone, type PatternSet } from './synth';

const BPM = 70;
const STEP = 15 / BPM;
const BAR_STEPS = 16;
const BAR = BAR_STEPS * STEP;

// Dm, Bbmaj7, Gm7, Asus4
const CHORDS = [
  [50, 53, 57, 60],
  [46, 50, 53, 57],
  [43, 50, 53, 58],
  [45, 52, 57, 62],
];

export function createCalm(ctx: AudioContext, out: AudioNode): PatternSet {
  const pads = ctx.createGain();
  pads.gain.value = 0.6;
  pads.connect(out);

  const plucks = ctx.createGain();
  plucks.connect(out);
  const echo = ctx.createDelay(2);
  echo.delayTime.value = STEP * 3;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.58;
  const damp = ctx.createBiquadFilter();
  damp.type = 'lowpass';
  damp.frequency.value = 2200;
  const wet = ctx.createGain();
  wet.gain.value = 0.75;
  plucks.connect(echo);
  echo.connect(damp);
  damp.connect(feedback);
  feedback.connect(echo);
  damp.connect(wet);
  wet.connect(out);

  return {
    bpm: BPM,
    schedule(step, time) {
      const bar = Math.floor(step / BAR_STEPS);
      const s = step % BAR_STEPS;
      if (s === 0) {
        CHORDS[bar % CHORDS.length].forEach((note, i) => {
          for (const detune of [-8, 8]) {
            tone(ctx, pads, {
              type: i % 2 ? 'triangle' : 'sine',
              freq: midiToFreq(note),
              detune,
              start: time,
              dur: BAR + 1.6,
              attack: 1.4,
              release: 1.8,
              gain: 0.05,
              lowpass: 900,
            });
          }
        });
        noise(ctx, pads, {
          filter: 'bandpass',
          freq: 500,
          freqEnd: 1100,
          q: 0.6,
          start: time,
          dur: BAR + 1.6,
          attack: 1.6,
          release: 1.8,
          gain: 0.06,
        });
      }
      if (s % 2 === 0 && Math.random() < 0.2) {
        tone(ctx, plucks, {
          type: 'triangle',
          freq: midiToFreq(scaleNote(ROOT + 24, Math.floor(Math.random() * 8))),
          start: time,
          dur: 0.9,
          gain: 0.09,
        });
      }
    },
  };
}
