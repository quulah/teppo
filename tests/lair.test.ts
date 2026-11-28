import { describe, expect, it } from 'vitest';
import { LAIR, SCORE } from '../src/sim/config';
import { scoreBreakdown } from '../src/sim/score';
import { step } from '../src/sim/step';
import type { GameState, Vec } from '../src/sim/types';
import { DT, IDLE, arena } from './helpers';

/** Teppo gone, the diver standing at `at` with oxygen to spare. */
function lair(at: Vec, gone = true): GameState {
  const state = arena();
  state.teppo.state = gone ? 'gone' : 'fighting';
  state.teppo.hp = 10;
  state.teppo.spearTimer = 1e6;
  state.teppo.lungeTimer = 1e6;
  state.teppo.boltTimer = 1e6;
  state.player.pos = { ...at };
  state.world.airPockets = [{ pos: { ...at }, radius: 1000 }];
  return state;
}

const hold = { ...IDLE, interact: true };

function steps(state: GameState, seconds: number, input = IDLE): void {
  for (let i = 0; i < Math.round(seconds / DT); i++) step(state, input, DT);
}

describe('lair objectives', () => {
  it('claim nothing while Teppo is still in the lair', () => {
    const state = lair(arena().lair.pearl.pos, false);
    steps(state, 0.1);
    state.player.pos = { ...state.lair.cage.pos };
    steps(state, LAIR.holdTime + 0.5, hold);
    expect(state.outcome).toBe('playing');
    expect(state.lair.pearl.taken).toBe(false);
    expect(state.lair.cage.progress).toBe(0);
  });

  it('ends the run with the pearl on touch', () => {
    const state = lair(arena().lair.pearl.pos);
    step(state, IDLE, DT);
    expect(state.outcome).toBe('pearl');
    expect(state.lair.pearl.taken).toBe(true);
    expect(state.events).toContainEqual(
      expect.objectContaining({ type: 'claim', ending: 'pearl' }),
    );
  });

  it('frees the murloc only after the full hold', () => {
    const state = lair(arena().lair.cage.pos);
    steps(state, LAIR.holdTime - 0.1, hold);
    expect(state.outcome).toBe('playing');
    expect(state.lair.cage.progress).toBeGreaterThan(0.9);
    for (let i = 0; i < 12 && state.outcome === 'playing'; i++) step(state, hold, DT);
    expect(state.outcome).toBe('friend');
    expect(state.events).toContainEqual(
      expect.objectContaining({ type: 'claim', ending: 'friend' }),
    );
  });

  it('resets the progress on release or when leaving reach', () => {
    const state = lair(arena().lair.cage.pos);
    steps(state, 1, hold);
    expect(state.lair.cage.progress).toBeGreaterThan(0.5);
    step(state, IDLE, DT);
    expect(state.lair.cage.progress).toBe(0);

    steps(state, 1, hold);
    state.player.pos.x += LAIR.claimReach + 5;
    step(state, hold, DT);
    expect(state.lair.cage.progress).toBe(0);
    steps(state, 1, hold);
    expect(state.outcome).toBe('playing');
  });

  it('scores the pearl above the friend above a loss', () => {
    const score = (outcome: GameState['outcome']) => {
      const state = lair(arena().lair.cage.pos);
      state.stats = { treasure: 300, kills: 200, deeds: 0 };
      state.player.maxDepth = 9000;
      state.outcome = outcome;
      return scoreBreakdown(state);
    };
    const pearl = score('pearl');
    const friend = score('friend');
    const dead = score('dead');
    expect(pearl.ending).toBe(SCORE.ending.pearl);
    expect(pearl.total).toBeGreaterThan(friend.total);
    expect(friend.total).toBeGreaterThan(dead.total);
  });
});
