import { describe, expect, it } from 'vitest';
import { HINT_RANGE, lairHints } from '../src/render/hints';
import { RETREAT_SECONDS, createRetreatTracker } from '../src/render/retreat';
import { cageFrames, pearlGrid } from '../src/render/sprites';
import { PALETTE } from '../src/render/palette';
import { arena } from './helpers';

describe('lair hints', () => {
  it('stay hidden until Teppo is gone', () => {
    const state = arena();
    state.player.pos = { ...state.lair.pearl.pos };
    expect(lairHints(state)).toEqual([]);
    state.teppo.state = 'gone';
    expect(lairHints(state).map((h) => h.lines[0][0])).toEqual(['TOUCH THE PEARL']);
  });

  it('name the cage action in range only', () => {
    const state = arena();
    state.teppo.state = 'gone';
    state.player.pos = { x: state.lair.cage.pos.x + HINT_RANGE + 1, y: state.lair.cage.pos.y };
    expect(lairHints(state)).toEqual([]);
    state.player.pos.x -= 2;
    expect(lairHints(state)[0].lines[0][0]).toBe("HOLD F TO FREE BRLRLRGGH'H");
  });

  it('give each objective its reward and its cost', () => {
    const state = arena();
    state.teppo.state = 'gone';
    state.player.pos = { ...state.lair.pearl.pos };
    const pearl = lairHints(state)[0].lines.map(([text]) => text);
    expect(pearl).toEqual(['TOUCH THE PEARL', 'UNTOLD RICHES', "BRLRLRGGH'H STAYS CAGED"]);
    state.player.pos = { ...state.lair.cage.pos };
    const cage = lairHints(state)
      .at(-1)!
      .lines.map(([text]) => text);
    expect(cage).toEqual(["HOLD F TO FREE BRLRLRGGH'H", 'ETERNAL FRIENDSHIP', 'THE PEARL IS LOST']);
  });

  it('drop the pearl hint once it is taken', () => {
    const state = arena();
    state.teppo.state = 'gone';
    state.lair.pearl.taken = true;
    state.player.pos = { ...state.lair.pearl.pos };
    expect(lairHints(state)).toEqual([]);
  });
});

describe('retreat fade', () => {
  it('runs over RETREAT_SECONDS from the moment Teppo is gone, and resets', () => {
    const state = arena();
    const tracker = createRetreatTracker();
    expect(tracker.update(state, 0.1)).toBe(0);
    state.teppo.state = 'gone';
    expect(tracker.update(state, RETREAT_SECONDS / 2)).toBeCloseTo(0.5);
    expect(tracker.update(state, 10)).toBe(1);
    state.teppo.state = 'fighting';
    expect(tracker.update(state, 0.1)).toBe(0);
  });

  it('treats a state first seen retreated as already faded', () => {
    const state = arena();
    state.teppo.state = 'gone';
    expect(createRetreatTracker().update(state, 0)).toBe(1);
  });
});

describe('lair sprites', () => {
  it('are rectangular and use palette characters', () => {
    for (const rows of [pearlGrid(), ...cageFrames()]) {
      expect(rows.every((row) => row.length === rows[0].length)).toBe(true);
      for (const ch of rows.join('')) expect(ch === '.' || ch in PALETTE).toBe(true);
    }
  });
});
