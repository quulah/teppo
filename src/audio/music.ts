import type { Mood } from '../sim/types';
import { createBoss } from './boss';
import { createCalm } from './calm';
import { createDanger } from './danger';
import type { PatternSet } from './synth';

const TICK_MS = 25;
const HORIZON = 0.1;
export const CROSSFADE = 1.5;
/** A track brought back within this many seconds of falling silent continues instead of restarting. */
export const RESUME_WINDOW = 8;
/** Extra scheduling after a fade-out ends, so tails are not cut. */
const FADE_TAIL = 0.3;

/** The step a silent track picks up from when it is faded back in. */
export function resumeStep(silentSince: number, now: number, step: number): number {
  return now - silentSince <= RESUME_WINDOW ? step : 0;
}

interface Track {
  bus: GainNode;
  set: PatternSet;
  stepDur: number;
  step: number;
  nextTime: number;
  /** Time after which the bus is silent and scheduling can stop; once past, when it fell silent. */
  audibleUntil: number;
}

export interface Music {
  setMood(mood: Mood): void;
}

export function createMusic(ctx: AudioContext, dest: AudioNode, initial: Mood): Music {
  const factories: Record<Mood, (out: AudioNode) => PatternSet> = {
    calm: (out) => createCalm(ctx, out),
    danger: (out) => createDanger(ctx, out),
    boss: (out) => createBoss(ctx, out),
  };
  const moods = Object.keys(factories) as Mood[];
  const tracks = {} as Record<Mood, Track>;
  for (const mood of moods) {
    const bus = ctx.createGain();
    bus.gain.value = mood === initial ? 1 : 0;
    bus.connect(dest);
    const set = factories[mood](bus);
    tracks[mood] = {
      bus,
      set,
      stepDur: 15 / set.bpm,
      step: 0,
      nextTime: ctx.currentTime + 0.05,
      audibleUntil: mood === initial ? Infinity : 0,
    };
  }
  let current = initial;

  function tick(): void {
    const now = ctx.currentTime;
    for (const mood of moods) {
      const t = tracks[mood];
      if (now > t.audibleUntil) {
        t.nextTime = now + 0.05;
        continue;
      }
      // Hidden tabs throttle setInterval; skip the backlog instead of replaying it at once.
      if (t.nextTime < now - 0.25) t.nextTime = now + 0.05;
      while (t.nextTime < now + HORIZON) {
        t.set.schedule(t.step, t.nextTime);
        t.nextTime += t.stepDur;
        t.step++;
      }
    }
  }
  setInterval(tick, TICK_MS);

  return {
    setMood(mood) {
      if (mood === current) return;
      current = mood;
      const now = ctx.currentTime;
      for (const m of moods) {
        const t = tracks[m];
        const target = m === mood ? 1 : 0;
        const { gain } = t.bus;
        // Anchor at the current value so a fade interrupted midway does not jump.
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(gain.value, now);
        gain.linearRampToValueAtTime(target, now + CROSSFADE);
        if (m === mood) {
          if (now > t.audibleUntil) {
            t.step = resumeStep(t.audibleUntil, now, t.step);
            t.nextTime = now + 0.05;
          }
          t.audibleUntil = Infinity;
        } else if (t.audibleUntil >= now) {
          // Also re-times a fade already under way: its ramp was just restarted from now.
          t.audibleUntil = now + CROSSFADE + FADE_TAIL;
        }
      }
    },
  };
}
