import type { Mood, MusicDepth } from '../sim/types';
import { createAbyss } from './abyss';
import { createBoss } from './boss';
import { createCalm } from './calm';
import { createDanger } from './danger';
import { createKelp } from './kelp';
import type { PatternSet } from './synth';

const TICK_MS = 25;
const HORIZON = 0.1;
export const CROSSFADE = 1.5;
/** A track brought back within this many seconds of falling silent continues instead of restarting. */
export const RESUME_WINDOW = 8;
/** Extra scheduling after a fade-out ends, so tails are not cut. */
const FADE_TAIL = 0.3;

export type TrackKey = `calm-${MusicDepth}` | 'danger' | 'boss';

/** Danger and boss play at any depth; only calm follows the diver down. */
export function trackFor(mood: Mood, depth: MusicDepth): TrackKey {
  return mood === 'calm' ? `calm-${depth}` : mood;
}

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
  setTrack(track: TrackKey): void;
}

export function createMusic(ctx: AudioContext, dest: AudioNode, initial: TrackKey): Music {
  const factories: Record<TrackKey, (out: AudioNode) => PatternSet> = {
    'calm-shallows': (out) => createCalm(ctx, out),
    'calm-kelp': (out) => createKelp(ctx, out),
    'calm-abyss': (out) => createAbyss(ctx, out),
    danger: (out) => createDanger(ctx, out),
    boss: (out) => createBoss(ctx, out),
  };
  const keys = Object.keys(factories) as TrackKey[];
  const tracks = {} as Record<TrackKey, Track>;
  for (const key of keys) {
    const bus = ctx.createGain();
    bus.gain.value = key === initial ? 1 : 0;
    bus.connect(dest);
    const set = factories[key](bus);
    tracks[key] = {
      bus,
      set,
      stepDur: 15 / set.bpm,
      step: 0,
      nextTime: ctx.currentTime + 0.05,
      audibleUntil: key === initial ? Infinity : 0,
    };
  }
  let current = initial;

  function tick(): void {
    const now = ctx.currentTime;
    for (const key of keys) {
      const t = tracks[key];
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
    setTrack(track) {
      if (track === current) return;
      current = track;
      const now = ctx.currentTime;
      for (const k of keys) {
        const t = tracks[k];
        const target = k === track ? 1 : 0;
        const { gain } = t.bus;
        // Anchor at the current value so a fade interrupted midway does not jump.
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(gain.value, now);
        gain.linearRampToValueAtTime(target, now + CROSSFADE);
        if (k === track) {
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
