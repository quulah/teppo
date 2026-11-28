import { ROOT, midiToFreq, scaleNote } from './notes';
import { noise, tone, type PatternSet } from './synth';

const BPM = 60;
const STEP = 15 / BPM;
const BAR_STEPS = 16;
/** Each chord holds for two bars: the Kelp Forest moves slower than the Shallows. */
const CHORD_BARS = 2;
const CHORD = CHORD_BARS * BAR_STEPS * STEP;

// Dm, Bb, Eb/G, Asus4: the same key as the Shallows, with a darker turn.
const CHORDS = [
  [38, 50, 53, 57],
  [34, 50, 53, 58],
  [31, 51, 55, 58],
  [33, 50, 52, 57],
];

/** Slower, darker and sparser than the Shallows, in the same key so the crossfade blends. */
export function createKelp(ctx: AudioContext, out: AudioNode): PatternSet {
  const pads = ctx.createGain();
  pads.gain.value = 0.6;
  pads.connect(out);

  const plucks = ctx.createGain();
  plucks.connect(out);
  const echo = ctx.createDelay(3);
  echo.delayTime.value = STEP * 6;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.6;
  const damp = ctx.createBiquadFilter();
  damp.type = 'lowpass';
  damp.frequency.value = 1100;
  const wet = ctx.createGain();
  wet.gain.value = 0.8;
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
      if (s === 0 && bar % CHORD_BARS === 0) {
        const [bass, ...upper] = CHORDS[(bar / CHORD_BARS) % CHORDS.length];
        tone(ctx, pads, {
          type: 'sine',
          freq: midiToFreq(bass),
          start: time,
          dur: CHORD + 2,
          attack: 2,
          release: 2.5,
          gain: 0.07,
        });
        upper.forEach((note, i) => {
          for (const detune of [-10, 10]) {
            tone(ctx, pads, {
              type: i % 2 ? 'triangle' : 'sawtooth',
              freq: midiToFreq(note - 12),
              detune,
              start: time,
              dur: CHORD + 2,
              attack: 2.4,
              release: 2.5,
              gain: 0.05,
              lowpass: 520,
              lowpassEnd: 1000,
            });
          }
        });
        // Slow swell of murky water.
        noise(ctx, pads, {
          filter: 'bandpass',
          freq: 260,
          freqEnd: 520,
          q: 0.8,
          start: time,
          dur: CHORD + 2,
          attack: CHORD / 2,
          release: CHORD / 2,
          gain: 0.05,
        });
      }
      if (s % 4 === 0 && Math.random() < 0.12) {
        tone(ctx, plucks, {
          type: 'sine',
          freq: midiToFreq(scaleNote(ROOT + 12, Math.floor(Math.random() * 8))),
          start: time,
          dur: 1.4,
          gain: 0.11,
        });
      }
    },
  };
}
