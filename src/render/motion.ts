import type { Vec } from '../sim/types';

const SAMPLE_SECONDS = 0.1;
const MAX_STEP_SECONDS = 0.1;

export interface Track {
  /** Velocity in px/s measured over the last sample window. */
  vx: number;
  vy: number;
  /** Smoothed drawing angle in radians, clockwise, owned by the caller. */
  angle: number;
  /** Animation phase in frames, owned by the caller. */
  phase: number;
  /** True on the first update, so callers can snap instead of easing. */
  fresh: boolean;
  /** Seconds since the previous update, clamped. */
  dt: number;
  x: number;
  y: number;
  sampledAt: number;
  seenAt: number;
}

/**
 * Measures how drawn things move between frames. Entries hang off the object itself, so a new game
 * (new objects) starts fresh and gone enemies are collected.
 */
export function createTracker() {
  const tracks = new WeakMap<object, Track>();
  return {
    update(key: object, pos: Vec, time: number): Track {
      let t = tracks.get(key);
      const fresh = !t;
      if (!t) {
        t = {
          vx: 0,
          vy: 0,
          angle: 0,
          phase: 0,
          dt: 0,
          fresh,
          x: pos.x,
          y: pos.y,
          sampledAt: time,
          seenAt: time,
        };
        tracks.set(key, t);
      }
      t.fresh = fresh;
      t.dt = Math.min(MAX_STEP_SECONDS, Math.max(0, time - t.seenAt));
      t.seenAt = time;
      if (time - t.sampledAt >= SAMPLE_SECONDS) {
        const span = time - t.sampledAt;
        t.vx = (pos.x - t.x) / span;
        t.vy = (pos.y - t.y) / span;
        t.x = pos.x;
        t.y = pos.y;
        t.sampledAt = time;
      }
      return t;
    },
  };
}
