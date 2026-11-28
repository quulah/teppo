import { describe, expect, it } from 'vitest';
import { TEPPO, TILE, TIMING, ZONES } from '../src/sim/config';
import { scoreBreakdown } from '../src/sim/score';
import { step } from '../src/sim/step';
import { damageTeppo } from '../src/sim/teppo';
import type { GameState, SimEvent } from '../src/sim/types';
import { DT, IDLE, arena, setSolid } from './helpers';

/** Steps and returns every event emitted on the way. */
function run(state: GameState, seconds: number): SimEvent['type'][] {
  const seen: SimEvent['type'][] = [];
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    step(state, IDLE, DT);
    seen.push(...state.events.map((e) => e.type));
  }
  return seen;
}

/** Encounter under way, the diver 60 px to Teppo's left with oxygen and health to spare. */
function fight(): GameState {
  const state = arena();
  state.player.pos = { x: state.teppo.pos.x - 60, y: state.teppo.pos.y };
  state.world.airPockets = [{ pos: { ...state.player.pos }, radius: 1000 }];
  state.player.hp = 1e6;
  step(state, IDLE, DT);
  return state;
}

describe('Teppo comes', () => {
  it('waits while the diver stays above the lair', () => {
    const state = arena();
    run(state, 5);
    expect(state.teppo.state).toBe('waiting');
    expect(state.mood).toBe('calm');
  });

  it('begins the encounter when the diver enters the lair', () => {
    const state = arena();
    state.player.upgrades.lamp = true;
    state.player.pos.y = ZONES[3].top + 10;
    step(state, IDLE, DT);
    expect(state.teppo.state).toBe('fighting');
    expect(state.mood).toBe('boss');
    expect(state.events.some((e) => e.type === 'teppoArrives')).toBe(true);
  });

  it('warns, then rises to the diver at four minutes', () => {
    const state = arena();
    state.world.airPockets = [{ pos: { ...state.player.pos }, radius: 1000 }];
    state.time = TIMING.teppoWarning - 1;
    expect(run(state, 2).filter((e) => e === 'teppoWarning')).toHaveLength(1);
    expect(state.teppo.state).toBe('waiting');

    state.time = TIMING.teppoArrival;
    step(state, IDLE, DT);
    expect(state.teppo.state).toBe('rising');
    expect(run(state, 50)).toContain('teppoArrives');
    expect(state.teppo.state).toBe('fighting');
    expect(state.mood).toBe('boss');
    const { pos } = state.teppo;
    expect(Math.hypot(pos.x - state.player.pos.x, pos.y - state.player.pos.y)).toBeLessThan(
      TEPPO.arriveDistance + 1,
    );
  });
});

describe("Teppo's attacks", () => {
  it('fires a spread of bolts that hurt the diver', () => {
    const state = fight();
    run(state, TEPPO.bolt.interval[0] + 0.1);
    expect(state.projectiles.filter((p) => p.from === 'teppo')).toHaveLength(TEPPO.bolt.count);
    run(state, 1);
    expect(state.player.hp).toBe(1e6 - TEPPO.bolt.damage);
  });

  it('enters phase two below half health, summoning sharks once', () => {
    const state = fight();
    damageTeppo(state, TEPPO.hp / 2 - 1);
    expect(state.teppo.phase).toBe(1);
    damageTeppo(state, 2);
    expect(state.teppo.phase).toBe(2);
    expect(state.enemies.map((e) => e.kind)).toEqual(['shark', 'shark']);
    expect(state.events.some((e) => e.type === 'phase2')).toBe(true);
    damageTeppo(state, 10);
    expect(state.enemies).toHaveLength(2);
  });
});

describe('the drag', () => {
  it('pulls the tethered diver in and ends the run as dragged', () => {
    const state = fight();
    state.teppo.tetherTimer = 0;
    step(state, IDLE, DT);
    expect(state.teppo.tether).not.toBeNull();
    expect(state.events.some((e) => e.type === 'tether')).toBe(true);
    const seen = run(state, 3);
    expect(state.outcome).toBe('dragged');
    expect(seen).toContain('defeat');
  });

  it('still pulls a diver who swims away', () => {
    const state = fight();
    state.teppo.tetherTimer = 0;
    for (let i = 0; i < 600; i++) step(state, { ...IDLE, moveX: -1 }, DT);
    expect(state.outcome).toBe('dragged');
  });

  it('closes in on a diver pinned behind terrain', () => {
    const state = fight();
    const wallX = Math.floor(state.teppo.pos.x / TILE) - 2;
    for (let ty = 0; ty < state.world.height; ty++) {
      setSolid(state, wallX, ty);
      setSolid(state, wallX + 1, ty);
    }
    state.teppo.tether = { damage: 0 };
    for (let i = 0; i < 1200 && state.outcome === 'playing'; i++) step(state, IDLE, DT);
    expect(state.outcome).toBe('dragged');
  });

  it('breaks and stuns Teppo when the diver deals enough damage', () => {
    const state = fight();
    state.teppo.tetherTimer = 0;
    step(state, IDLE, DT);
    damageTeppo(state, TEPPO.tether.breakDamage - 1);
    expect(state.teppo.tether).not.toBeNull();
    damageTeppo(state, 1);
    expect(state.teppo.tether).toBeNull();
    expect(state.teppo.state).toBe('stunned');
    expect(state.events.some((e) => e.type === 'tetherBreak')).toBe(true);
    run(state, TEPPO.stun + 0.1);
    expect(state.teppo.state).toBe('fighting');
    expect(state.outcome).toBe('playing');
  });

  it('is broken at once by a tide ward charge', () => {
    const state = fight();
    state.player.wardCharges = 3;
    state.teppo.tetherTimer = 0;
    step(state, IDLE, DT);
    expect(state.teppo.tether).toBeNull();
    expect(state.player.wardCharges).toBe(2);
    expect(state.events.some((e) => e.type === 'tetherBreak')).toBe(true);
  });
});

describe('victory', () => {
  it('ends the run and awards the boss bonus when Teppo dies', () => {
    const state = fight();
    damageTeppo(state, TEPPO.hp);
    expect(state.teppo.state).toBe('dead');
    expect(state.outcome).toBe('victory');
    expect(state.events.some((e) => e.type === 'victory')).toBe(true);
    expect(scoreBreakdown(state).boss).toBe(5000);
  });

  it('is reachable with the knife', () => {
    const state = fight();
    state.player.pos.x = state.teppo.pos.x - 20;
    state.teppo.tetherTimer = 1e6;
    for (let i = 0; i < 1200 && state.outcome === 'playing'; i++)
      step(state, { ...IDLE, attack: true }, DT);
    expect(state.outcome).toBe('victory');
  });
});
