import { noise, tone } from './synth';

/** Rising whine ending at the throw; the detuned pair beats as a gentle tremolo. */
export function spearWindup(ctx: AudioContext, dest: AudioNode, t: number): number {
  for (const detune of [-14, 14]) {
    tone(ctx, dest, {
      type: 'sine',
      freq: 420,
      freqEnd: 1250,
      detune,
      start: t,
      dur: 0.7,
      attack: 0.55,
      release: 0.08,
      gain: 0.05,
    });
  }
  tone(ctx, dest, {
    type: 'sawtooth',
    freq: 210,
    freqEnd: 625,
    start: t,
    dur: 0.7,
    attack: 0.55,
    release: 0.08,
    gain: 0.025,
    lowpass: 1800,
  });
  for (const freq of [3100, 4370]) {
    tone(ctx, dest, {
      type: 'sine',
      freq,
      freqEnd: freq * 1.08,
      start: t + 0.1,
      dur: 0.6,
      attack: 0.4,
      release: 0.1,
      gain: 0.012,
    });
  }
  return 0.75;
}

/** Whoosh with a short rope hiss and a low release thunk. */
export function spearThrow(ctx: AudioContext, dest: AudioNode, t: number): number {
  noise(ctx, dest, {
    filter: 'bandpass',
    freq: 600,
    freqEnd: 3200,
    q: 1.5,
    start: t,
    dur: 0.18,
    attack: 0.05,
    gain: 0.26,
  });
  noise(ctx, dest, {
    filter: 'bandpass',
    freq: 3200,
    freqEnd: 500,
    q: 1.5,
    start: t + 0.15,
    dur: 0.2,
    attack: 0.03,
    gain: 0.2,
  });
  noise(ctx, dest, {
    filter: 'highpass',
    freq: 5000,
    start: t + 0.02,
    dur: 0.3,
    attack: 0.05,
    gain: 0.05,
  });
  tone(ctx, dest, {
    type: 'sine',
    freq: 130,
    freqEnd: 55,
    start: t,
    dur: 0.12,
    attack: 0.003,
    gain: 0.3,
  });
  return 0.4;
}

/** Plucked-string twang: fundamental plus decaying harmonics, each with a quick pitch drop. */
function twang(
  ctx: AudioContext,
  dest: AudioNode,
  start: number,
  freq: number,
  gain: number,
): void {
  [1, 2, 3, 4].forEach((n, i) =>
    tone(ctx, dest, {
      type: 'sine',
      freq: freq * n * 1.12,
      freqEnd: freq * n,
      start,
      dur: 0.45 / (1 + i * 0.5),
      attack: 0.002,
      gain: gain / (1 + i),
    }),
  );
}

/** Dull thwack plus a taut rope twang. */
export function spearHit(ctx: AudioContext, dest: AudioNode, t: number): number {
  tone(ctx, dest, {
    type: 'sine',
    freq: 160,
    freqEnd: 50,
    start: t,
    dur: 0.15,
    attack: 0.002,
    gain: 0.4,
  });
  noise(ctx, dest, {
    filter: 'lowpass',
    freq: 1100,
    start: t,
    dur: 0.08,
    attack: 0.002,
    gain: 0.3,
  });
  twang(ctx, dest, t + 0.03, 180, 0.2);
  return 0.55;
}

/** Short fibrous rip, quiet enough to repeat. */
export function ropeHack(ctx: AudioContext, dest: AudioNode, t: number): number {
  noise(ctx, dest, {
    filter: 'bandpass',
    freq: 4200,
    freqEnd: 2600,
    q: 2,
    start: t,
    dur: 0.1,
    attack: 0.004,
    gain: 0.08,
  });
  tone(ctx, dest, {
    type: 'square',
    freq: 1800,
    freqEnd: 600,
    start: t,
    dur: 0.02,
    attack: 0.001,
    gain: 0.03,
    lowpass: 3000,
  });
  return 0.13;
}

/** Crack, a decaying twang, then a low relief thud. */
export function ropeSnap(ctx: AudioContext, dest: AudioNode, t: number): number {
  noise(ctx, dest, {
    filter: 'highpass',
    freq: 1800,
    start: t,
    dur: 0.08,
    attack: 0.001,
    gain: 0.4,
  });
  tone(ctx, dest, {
    type: 'square',
    freq: 3000,
    freqEnd: 300,
    start: t,
    dur: 0.05,
    attack: 0.001,
    gain: 0.16,
    lowpass: 5000,
  });
  twang(ctx, dest, t + 0.04, 240, 0.14);
  tone(ctx, dest, {
    type: 'sine',
    freq: 90,
    freqEnd: 40,
    start: t + 0.12,
    dur: 0.35,
    attack: 0.01,
    gain: 0.3,
  });
  return 0.5;
}

/** Detuned low saws; the low-pass closes, then opens into the dash. */
export function lungeWindup(ctx: AudioContext, dest: AudioNode, t: number): number {
  const growl = (
    start: number,
    lowpass: number,
    lowpassEnd: number,
    attack: number,
    gain: number,
  ) => {
    for (const [freq, detune] of [
      [52, -12],
      [52, 12],
      [78, 0],
    ]) {
      tone(ctx, dest, {
        type: 'sawtooth',
        freq,
        freqEnd: freq * 1.25,
        detune,
        start,
        dur: 0.35,
        attack,
        release: 0.1,
        gain,
        lowpass,
        lowpassEnd,
        q: 3,
      });
    }
  };
  growl(t, 800, 160, 0.08, 0.1);
  growl(t + 0.25, 160, 1000, 0.1, 0.16);
  return 0.65;
}

/** Heavy whoosh with a descending sweep and a soft low boom. */
export function lunge(ctx: AudioContext, dest: AudioNode, t: number): number {
  noise(ctx, dest, {
    filter: 'bandpass',
    freq: 1400,
    freqEnd: 200,
    q: 0.8,
    start: t,
    dur: 0.45,
    attack: 0.04,
    gain: 0.35,
  });
  tone(ctx, dest, {
    type: 'sawtooth',
    freq: 260,
    freqEnd: 45,
    start: t,
    dur: 0.45,
    attack: 0.02,
    gain: 0.12,
    lowpass: 700,
  });
  tone(ctx, dest, {
    type: 'sine',
    freq: 80,
    freqEnd: 32,
    start: t,
    dur: 0.5,
    attack: 0.01,
    gain: 0.4,
  });
  return 0.55;
}
