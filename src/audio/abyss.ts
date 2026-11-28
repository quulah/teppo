import { ROOT, midiToFreq, scaleNote } from './notes';
import { noise, tone, type PatternSet } from './synth';

const BPM = 56;
const STEP = 15 / BPM;
const BAR_STEPS = 16;
/** The drone's filter opens over one phrase and closes over the next. */
const PHRASE_BARS = 4;
const PHRASE = PHRASE_BARS * BAR_STEPS * STEP;
/** Steps of the two heartbeat thumps in each bar. */
const BEAT = [0, 3];
const PING_CHANCE = 0.35;

/** Dark and low: a drone, a slow heartbeat and the odd distant ping. No grid of drums, so it never reads as danger. */
export function createAbyss(ctx: AudioContext, out: AudioNode): PatternSet {
  const pings = ctx.createGain();
  pings.connect(out);
  const echo = ctx.createDelay(4);
  echo.delayTime.value = STEP * 7;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.65;
  const damp = ctx.createBiquadFilter();
  damp.type = 'lowpass';
  damp.frequency.value = 1800;
  const wet = ctx.createGain();
  wet.gain.value = 0.9;
  pings.connect(echo);
  echo.connect(damp);
  damp.connect(feedback);
  feedback.connect(echo);
  damp.connect(wet);
  wet.connect(out);

  let pingStep = -1;

  return {
    bpm: BPM,
    schedule(step, time) {
      const bar = Math.floor(step / BAR_STEPS);
      const s = step % BAR_STEPS;

      if (s === 0 && bar % PHRASE_BARS === 0) {
        const opening = (bar / PHRASE_BARS) % 2 === 0;
        for (const [note, detune, gain] of [
          [ROOT, -6, 0.07],
          [ROOT, 6, 0.07],
          [ROOT + 7, 0, 0.035],
        ]) {
          tone(ctx, out, {
            type: 'sawtooth',
            freq: midiToFreq(note),
            detune,
            start: time,
            dur: PHRASE + 3,
            attack: 3,
            release: 3,
            gain,
            lowpass: opening ? 160 : 520,
            lowpassEnd: opening ? 520 : 160,
            q: 2,
          });
        }
        noise(ctx, out, {
          filter: 'lowpass',
          freq: 180,
          start: time,
          dur: PHRASE + 3,
          attack: 3,
          release: 3,
          gain: 0.06,
        });
      }

      if (BEAT.includes(s)) {
        tone(ctx, out, {
          type: 'sine',
          freq: 62,
          freqEnd: 38,
          start: time,
          dur: 0.32,
          attack: 0.01,
          gain: s === 0 ? 0.28 : 0.18,
        });
      }

      if (s === 0) pingStep = Math.random() < PING_CHANCE ? 4 + Math.floor(Math.random() * 10) : -1;
      if (s === pingStep) {
        tone(ctx, pings, {
          type: 'sine',
          freq: midiToFreq(scaleNote(ROOT + 36, Math.floor(Math.random() * 5))),
          start: time,
          dur: 0.6,
          attack: 0.01,
          gain: 0.035,
        });
      }
    },
  };
}
