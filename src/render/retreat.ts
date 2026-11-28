import type { GameState } from '../sim/types';

export const RETREAT_SECONDS = 1.5;
/** Pixels Teppo sinks over the whole fade. */
export const RETREAT_SINK = 14;

export interface RetreatTracker {
  /** Advances by `dt` and returns how far Teppo's fade-out is, 0 (not retreating) to 1 (gone). */
  update(state: GameState, dt: number): number;
}

/** A state first seen already retreated counts as faded, so a loaded or restarted scene does not replay it. */
export function createRetreatTracker(): RetreatTracker {
  let seen: GameState | null = null;
  let elapsed = 0;
  return {
    update(state, dt) {
      if (state.teppo.state !== 'gone') elapsed = 0;
      else if (state !== seen) elapsed = RETREAT_SECONDS;
      else elapsed = Math.min(RETREAT_SECONDS, elapsed + dt);
      seen = state;
      return elapsed / RETREAT_SECONDS;
    },
  };
}
