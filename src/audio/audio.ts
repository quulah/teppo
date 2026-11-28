import type { Mood, SimEvent } from '../sim/types';
import { createMuffle, type Muffle } from './muffle';
import { createMusic, type Music } from './music';
import { createSfx } from './sfx';

export interface Audio {
  /** Called on every key press; the first call may create the audio context. */
  resume(): void;
  setMood(mood: Mood): void;
  handle(events: readonly SimEvent[]): void;
  /** Returns the new muted state. */
  toggleMute(): boolean;
}

const MUTE_RAMP = 0.08;

interface Engine {
  ctx: AudioContext;
  master: GainNode;
  music: Music;
  muffle: Muffle;
  sfx: (events: readonly SimEvent[]) => void;
}

function createEngine(muted: boolean, mood: Mood): Engine {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = muted ? 0 : 1;
  const limiter = ctx.createDynamicsCompressor();
  master.connect(limiter);
  limiter.connect(ctx.destination);
  const muffle = createMuffle(ctx, master);
  return {
    ctx,
    master,
    music: createMusic(ctx, muffle.input, mood),
    muffle,
    sfx: createSfx(ctx, master),
  };
}

export function createAudio(): Audio {
  let supported = typeof AudioContext !== 'undefined';
  let muted = false;
  let mood: Mood = 'calm';
  let engine: Engine | null = null;

  return {
    resume() {
      if (!engine && supported) {
        try {
          engine = createEngine(muted, mood);
        } catch {
          supported = false;
        }
      }
      if (engine?.ctx.state === 'suspended') engine.ctx.resume().catch(() => {});
    },
    setMood(next) {
      mood = next;
      engine?.music.setMood(next);
    },
    handle(events) {
      if (!engine || engine.ctx.state !== 'running') return;
      if (events.some((e) => e.type === 'inked')) engine.muffle.inked();
      if (!muted) engine.sfx(events);
    },
    toggleMute() {
      muted = !muted;
      if (engine) {
        const { gain } = engine.master;
        const now = engine.ctx.currentTime;
        // Anchor first so the ramp starts from the current value, not the last scheduled one.
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(gain.value, now);
        gain.linearRampToValueAtTime(muted ? 0 : 1, now + MUTE_RAMP);
      }
      return muted;
    },
  };
}
