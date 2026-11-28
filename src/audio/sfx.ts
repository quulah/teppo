import type { Resource, SimEvent } from '../sim/types';
import {
  lunge,
  lungeWindup,
  ropeHack,
  ropeSnap,
  spearHit,
  spearThrow,
  spearWindup,
} from './attacks';
import { friendEnding, pearlEnding } from './endings';
import { noise, tone } from './synth';

const MIN_GAP = 0.04;
const MAX_VOICES = 12;
const ALWAYS_PLAY = new Set<SimEvent['type']>(['claim', 'defeat', 'teppoArrives', 'teppoRetreats']);

const PICKUP_FREQ: Record<Exclude<Resource, 'pearl'>, number> = {
  shell: 784,
  stone: 587,
  kelp: 698,
  scrap: 523,
};
const SPARKLE = [1175, 1480, 1760, 2349];
const GONG_BASE = 174.61;
/** Inharmonic partials as [ratio, gain, seconds]. */
const GONG: [number, number, number][] = [
  [1, 0.14, 2.8],
  [2.76, 0.08, 2],
  [5.4, 0.05, 1.3],
  [8.93, 0.03, 0.8],
];
const DOOM = [349.23, 293.66, 233.08, 174.61];

type Effect<T extends SimEvent['type']> = (
  ctx: AudioContext,
  dest: AudioNode,
  t: number,
  event: Extract<SimEvent, { type: T }>,
) => number;

/** Each effect schedules its sound at `t` and returns how long it lasts. */
const EFFECTS: { [T in SimEvent['type']]: Effect<T> } = {
  collect(ctx, dest, t, e) {
    if (e.resource === 'pearl') {
      SPARKLE.forEach((freq, i) =>
        tone(ctx, dest, { type: 'sine', freq, start: t + i * 0.055, dur: 0.18, gain: 0.14 }),
      );
      return 0.45;
    }
    const freq = PICKUP_FREQ[e.resource];
    tone(ctx, dest, { type: 'square', freq, start: t, dur: 0.07, gain: 0.08, lowpass: 3000 });
    tone(ctx, dest, {
      type: 'square',
      freq: freq * 1.5,
      start: t + 0.06,
      dur: 0.12,
      gain: 0.08,
      lowpass: 3000,
    });
    return 0.2;
  },
  attack(ctx, dest, t, e) {
    if (e.weapon === 'knife') {
      noise(ctx, dest, {
        filter: 'bandpass',
        freq: 3500,
        freqEnd: 700,
        q: 1.5,
        start: t,
        dur: 0.13,
        gain: 0.25,
      });
      return 0.15;
    }
    tone(ctx, dest, { type: 'sine', freq: 170, freqEnd: 50, start: t, dur: 0.2, gain: 0.4 });
    noise(ctx, dest, { filter: 'lowpass', freq: 900, start: t, dur: 0.08, gain: 0.2 });
    return 0.25;
  },
  hit(ctx, dest, t) {
    tone(ctx, dest, {
      type: 'square',
      freq: 240,
      freqEnd: 110,
      start: t,
      dur: 0.09,
      gain: 0.16,
      lowpass: 2000,
    });
    noise(ctx, dest, { filter: 'bandpass', freq: 1800, start: t, dur: 0.05, gain: 0.2 });
    return 0.12;
  },
  hurt(ctx, dest, t) {
    tone(ctx, dest, {
      type: 'sawtooth',
      freq: 230,
      freqEnd: 60,
      start: t,
      dur: 0.4,
      gain: 0.3,
      lowpass: 700,
    });
    tone(ctx, dest, {
      type: 'square',
      freq: 115,
      freqEnd: 40,
      start: t,
      dur: 0.4,
      gain: 0.15,
      lowpass: 500,
    });
    return 0.45;
  },
  kill(ctx, dest, t) {
    tone(ctx, dest, { type: 'square', freq: 330, start: t, dur: 0.07, gain: 0.12, lowpass: 2500 });
    tone(ctx, dest, {
      type: 'square',
      freq: 660,
      freqEnd: 1320,
      start: t + 0.07,
      dur: 0.14,
      gain: 0.12,
      lowpass: 2500,
    });
    noise(ctx, dest, { filter: 'bandpass', freq: 1200, start: t, dur: 0.12, gain: 0.2 });
    return 0.25;
  },
  anglerWindup(ctx, dest, t) {
    // Rising glassy blip over the windup: a sine and a soft fifth with a faint shimmer on top.
    tone(ctx, dest, {
      type: 'sine',
      freq: 660,
      freqEnd: 1320,
      start: t,
      dur: 0.3,
      attack: 0.2,
      release: 0.06,
      gain: 0.06,
    });
    tone(ctx, dest, {
      type: 'triangle',
      freq: 990,
      freqEnd: 1980,
      start: t + 0.05,
      dur: 0.25,
      attack: 0.15,
      release: 0.06,
      gain: 0.025,
    });
    tone(ctx, dest, {
      type: 'sine',
      freq: 3960,
      freqEnd: 4400,
      start: t + 0.12,
      dur: 0.2,
      attack: 0.1,
      release: 0.06,
      gain: 0.008,
    });
    return 0.35;
  },
  inkSpit(ctx, dest, t) {
    noise(ctx, dest, {
      filter: 'bandpass',
      freq: 400,
      freqEnd: 1800,
      q: 1.5,
      start: t,
      dur: 0.25,
      attack: 0.08,
      gain: 0.13,
    });
    noise(ctx, dest, {
      filter: 'bandpass',
      freq: 1800,
      freqEnd: 600,
      q: 1.5,
      start: t + 0.15,
      dur: 0.3,
      attack: 0.05,
      gain: 0.13,
    });
    tone(ctx, dest, { type: 'sine', freq: 90, start: t, dur: 0.45, gain: 0.12, attack: 0.1 });
    for (const [at, freq] of [
      [0.1, 520],
      [0.21, 700],
      [0.32, 450],
    ])
      tone(ctx, dest, {
        type: 'sine',
        freq,
        freqEnd: freq * 1.8,
        start: t + at,
        dur: 0.05,
        gain: 0.06,
      });
    return 0.45;
  },
  inked(ctx, dest, t) {
    tone(ctx, dest, { type: 'sine', freq: 120, freqEnd: 50, start: t, dur: 0.3, gain: 0.4 });
    noise(ctx, dest, {
      filter: 'lowpass',
      freq: 1200,
      freqEnd: 150,
      q: 1,
      start: t,
      dur: 0.5,
      attack: 0.01,
      gain: 0.28,
    });
    return 0.55;
  },
  craft(ctx, dest, t) {
    tone(ctx, dest, { type: 'sine', freq: 659.25, start: t, dur: 0.35, gain: 0.18 });
    tone(ctx, dest, { type: 'sine', freq: 987.77, start: t + 0.13, dur: 0.55, gain: 0.18 });
    tone(ctx, dest, { type: 'triangle', freq: 1975.5, start: t + 0.13, dur: 0.4, gain: 0.06 });
    return 0.7;
  },
  lowOxygen(ctx, dest, t) {
    for (const offset of [0, 0.14]) {
      tone(ctx, dest, {
        type: 'square',
        freq: 1000,
        start: t + offset,
        dur: 0.09,
        gain: 0.12,
        lowpass: 3000,
      });
    }
    return 0.25;
  },
  teppoWarning(ctx, dest, t) {
    for (const [freq, detune] of [
      [73.42, -6],
      [73.42, 6],
      [110, 0],
    ]) {
      tone(ctx, dest, {
        type: 'sawtooth',
        freq,
        detune,
        start: t,
        dur: 2.6,
        attack: 1.2,
        release: 1.2,
        gain: 0.14,
        lowpass: 380,
      });
    }
    return 2.7;
  },
  teppoArrives(ctx, dest, t) {
    tone(ctx, dest, {
      type: 'sine',
      freq: 95,
      freqEnd: 28,
      start: t,
      dur: 1.4,
      attack: 0.01,
      gain: 0.8,
    });
    noise(ctx, dest, {
      filter: 'lowpass',
      freq: 500,
      freqEnd: 60,
      start: t,
      dur: 1.4,
      attack: 0.01,
      gain: 0.5,
    });
    tone(ctx, dest, {
      type: 'sawtooth',
      freq: 520,
      freqEnd: 40,
      start: t,
      dur: 1.6,
      attack: 0.02,
      gain: 0.14,
      lowpass: 900,
    });
    return 1.7;
  },
  lungeWindup,
  lunge,
  spearWindup,
  spearThrow,
  ropeHack,
  ropeSnap,
  spearHit,
  tetherBreak(ctx, dest, t) {
    noise(ctx, dest, {
      filter: 'highpass',
      freq: 2200,
      start: t,
      dur: 0.07,
      attack: 0.002,
      gain: 0.35,
    });
    tone(ctx, dest, {
      type: 'square',
      freq: 900,
      freqEnd: 180,
      start: t,
      dur: 0.12,
      attack: 0.002,
      gain: 0.15,
      lowpass: 3000,
    });
    return 0.15;
  },
  phase2(ctx, dest, t) {
    noise(ctx, dest, {
      filter: 'lowpass',
      freq: 1400,
      freqEnd: 220,
      q: 4,
      start: t,
      dur: 1.5,
      attack: 0.05,
      gain: 0.5,
    });
    tone(ctx, dest, {
      type: 'sawtooth',
      freq: 90,
      freqEnd: 45,
      start: t,
      dur: 1.5,
      attack: 0.05,
      gain: 0.25,
      lowpass: 600,
    });
    return 1.6;
  },
  teppoRetreats(ctx, dest, t) {
    for (const detune of [-8, 8]) {
      tone(ctx, dest, {
        type: 'sawtooth',
        freq: 80,
        freqEnd: 30,
        detune,
        start: t,
        dur: 3,
        attack: 0.4,
        gain: 0.16,
        lowpass: 400,
        lowpassEnd: 70,
      });
    }
    tone(ctx, dest, {
      type: 'sine',
      freq: 70,
      freqEnd: 32,
      start: t,
      dur: 3,
      attack: 0.3,
      gain: 0.35,
    });
    GONG.forEach(([ratio, gain, dur]) =>
      tone(ctx, dest, {
        type: 'sine',
        freq: GONG_BASE * ratio,
        start: t + 0.15,
        dur,
        attack: 0.01,
        gain,
      }),
    );
    noise(ctx, dest, {
      filter: 'bandpass',
      freq: 500,
      freqEnd: 150,
      q: 1.2,
      start: t,
      dur: 3,
      attack: 1,
      release: 1.8,
      gain: 0.25,
    });
    return 3.1;
  },
  claim: (ctx, dest, t, e) =>
    e.ending === 'pearl' ? pearlEnding(ctx, dest, t) : friendEnding(ctx, dest, t),
  defeat(ctx, dest, t) {
    DOOM.forEach((freq, i) => {
      tone(ctx, dest, {
        type: 'sawtooth',
        freq,
        freqEnd: freq * 0.97,
        start: t + i * 0.45,
        dur: 0.6,
        attack: 0.02,
        gain: 0.14,
        lowpass: 700,
      });
    });
    tone(ctx, dest, {
      type: 'sine',
      freq: 55,
      freqEnd: 30,
      start: t + DOOM.length * 0.45,
      dur: 1.8,
      attack: 0.05,
      gain: 0.5,
    });
    return 3.6;
  },
};

function play<T extends SimEvent['type']>(
  ctx: AudioContext,
  dest: AudioNode,
  t: number,
  event: Extract<SimEvent, { type: T }>,
): number {
  return EFFECTS[event.type as T](ctx, dest, t, event);
}

export function createSfx(
  ctx: AudioContext,
  dest: AudioNode,
): (events: readonly SimEvent[]) => void {
  const lastPlayed = new Map<SimEvent['type'], number>();
  let endTimes: number[] = [];

  return (events) => {
    const now = ctx.currentTime;
    for (const event of events) {
      endTimes = endTimes.filter((end) => end > now);
      if (!ALWAYS_PLAY.has(event.type)) {
        const last = lastPlayed.get(event.type);
        if ((last !== undefined && now - last < MIN_GAP) || endTimes.length >= MAX_VOICES) continue;
      }
      lastPlayed.set(event.type, now);
      endTimes.push(now + play(ctx, dest, now, event));
    }
  };
}
