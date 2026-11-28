import { describe, expect, it } from 'vitest';
import { TIMING, ZONES } from '../src/sim/config';
import { step } from '../src/sim/step';
import type { GameState } from '../src/sim/types';
import { DT, IDLE, arena } from './helpers';

const border = (name: string) => ZONES.find((z) => z.name === name)!.top;
const margin = TIMING.depthMusicMargin;

/** Puts the diver at `y` and runs one step. */
function at(state: GameState, y: number): GameState {
  state.player.pos.y = y;
  step(state, IDLE, DT);
  return state;
}

describe('music depth', () => {
  it('starts in the Shallows', () => {
    expect(arena().musicDepth).toBe('shallows');
  });

  it('follows the diver down through the zones', () => {
    const state = arena();
    expect(at(state, border('kelp') + margin + 8).musicDepth).toBe('kelp');
    expect(at(state, border('abyss') + margin + 8).musicDepth).toBe('abyss');
    expect(at(state, border('kelp') - margin - 8).musicDepth).toBe('shallows');
  });

  it('holds its track while the diver bobs on a border', () => {
    const state = arena();
    const kelp = border('kelp');
    for (const y of [kelp - 8, kelp + 8, kelp + margin - 8, kelp - margin + 8, kelp])
      expect(at(state, y).musicDepth).toBe('shallows');
    at(state, kelp + margin + 8);
    for (const y of [kelp + 8, kelp - 8, kelp - margin + 8, kelp])
      expect(at(state, y).musicDepth).toBe('kelp');
  });

  it('plays the Abyss track in the lair', () => {
    const state = arena();
    expect(at(state, border('lair') + margin + 8).musicDepth).toBe('abyss');
  });
});
