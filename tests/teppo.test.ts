import { describe, expect, it } from 'vitest';
import { SCORE, TEPPO, TILE, TIMING, ZONES } from '../src/sim/config';
import { spawnEnemy } from '../src/sim/enemies';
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

describe('Teppo prowls', () => {
  it('loops slowly in the upper lair while waiting', () => {
    const state = arena();
    const lair = ZONES[3];
    const seen: number[] = [];
    for (let i = 0; i < 60 * 120; i++) {
      step(state, IDLE, DT);
      const { pos, vel } = state.teppo;
      expect(pos.x).toBeGreaterThan(0);
      expect(pos.x).toBeLessThan(state.world.width * TILE);
      expect(pos.y).toBeGreaterThan(lair.top);
      expect(pos.y).toBeLessThan(lair.top + (lair.bottom - lair.top) / 2);
      expect(Math.hypot(vel.x, vel.y)).toBeGreaterThan(TEPPO.prowl.speed * 0.3);
      expect(Math.hypot(vel.x, vel.y)).toBeLessThan(TEPPO.prowl.speed * 1.5);
      if (i % 600 === 0) seen.push(pos.x);
    }
    expect(Math.max(...seen) - Math.min(...seen)).toBeGreaterThan(TEPPO.prowl.radiusX);
  });

  it('prowls the same way on every run', () => {
    const a = arena();
    const b = arena();
    run(a, 30);
    run(b, 30);
    expect(a.teppo.pos).toEqual(b.teppo.pos);
  });

  it('rises from wherever he is on schedule', () => {
    const state = arena();
    state.world.airPockets = [{ pos: { ...state.player.pos }, radius: 1000 }];
    state.time = TIMING.teppoArrival - 5;
    run(state, 6);
    expect(state.teppo.state).not.toBe('waiting');
  });
});

describe('Teppo stalks and lunges', () => {
  /** A fight with every scheduled attack held off. */
  function stalking(): GameState {
    const state = fight();
    state.teppo.lungeTimer = 1e6;
    state.teppo.tetherTimer = 1e6;
    state.teppo.boltTimer = 1e6;
    return state;
  }

  it('orbits the diver, swinging between the radius bounds', () => {
    const state = stalking();
    run(state, 3);
    let min = Infinity;
    let max = 0;
    for (let i = 0; i < 60 * 15; i++) {
      step(state, IDLE, DT);
      const d = Math.hypot(
        state.teppo.pos.x - state.player.pos.x,
        state.teppo.pos.y - state.player.pos.y,
      );
      min = Math.min(min, d);
      max = Math.max(max, d);
      expect(Math.hypot(state.teppo.vel.x, state.teppo.vel.y)).toBeGreaterThan(0);
    }
    expect(min).toBeGreaterThan(TEPPO.stalk.radiusMin - 8);
    expect(min).toBeLessThan(TEPPO.stalk.radiusMin + 15);
    expect(max).toBeLessThan(TEPPO.stalk.radiusMax + 8);
    expect(max).toBeGreaterThan(TEPPO.stalk.radiusMax - 15);
  });

  it('keeps circling through terrain', () => {
    const state = stalking();
    for (let ty = 0; ty < state.world.height; ty++) setSolid(state, 14, ty);
    const before = { ...state.teppo.pos };
    run(state, 5);
    expect(state.teppo.pos).not.toEqual(before);
  });

  it('lunges after a telegraph, hurting the diver once', () => {
    const state = stalking();
    state.teppo.lungeTimer = 0;
    const seen = run(state, 0.1);
    expect(seen).toContain('lungeWindup');
    expect(state.teppo.action?.phase).toBe('windup');
    const before = { ...state.teppo.pos };
    run(state, TEPPO.lunge.windup - 0.1 - DT * 2);
    expect(state.teppo.pos).toEqual(before);
    const later = run(state, 0.1);
    expect(later).toContain('lunge');
    expect(state.teppo.action?.phase).toBe('active');
    const rest = run(state, TEPPO.lunge.time + 0.2);
    expect(rest.filter((e) => e === 'hurt')).toHaveLength(1);
    expect(state.player.hp).toBe(1e6 - TEPPO.lunge.damage);
    expect(state.teppo.action).toBeNull();
  });

  it('dashes along the aim fixed at the end of the windup', () => {
    const state = stalking();
    state.teppo.lungeTimer = 0;
    run(state, TEPPO.lunge.windup + 0.05);
    const aim = { ...state.teppo.action!.aim };
    state.player.pos.y -= 40;
    run(state, 0.1);
    expect(state.teppo.action!.aim).toEqual(aim);
    expect(state.teppo.vel.x).toBeCloseTo(aim.x * TEPPO.lunge.speed);
  });

  it('respects armour and invulnerability', () => {
    const armoured = stalking();
    armoured.player.upgrades.armour = true;
    armoured.teppo.lungeTimer = 0;
    run(armoured, 2);
    expect(armoured.player.hp).toBeCloseTo(1e6 - TEPPO.lunge.damage * 0.6);

    const shielded = stalking();
    shielded.player.invulnerable = 1e6;
    shielded.teppo.lungeTimer = 0;
    run(shielded, 2);
    expect(shielded.player.hp).toBe(1e6);
  });

  it('lunges more often in phase two', () => {
    const state = stalking();
    state.teppo.phase = 2;
    state.teppo.lungeTimer = 0;
    step(state, IDLE, DT);
    expect(state.teppo.lungeTimer).toBe(TEPPO.lunge.interval[1]);
  });

  it('stops moving and acting when stunned', () => {
    const state = stalking();
    state.teppo.state = 'stunned';
    state.teppo.stunTimer = 1;
    state.teppo.lungeTimer = 0;
    const before = { ...state.teppo.pos };
    run(state, 0.9);
    expect(state.teppo.pos).toEqual(before);
    expect(state.teppo.action).toBeNull();
  });
});

describe("Teppo's attacks", () => {
  it('fires a spread of bolts that hurt the diver', () => {
    const state = fight();
    state.teppo.lungeTimer = 1e6;
    state.teppo.tetherTimer = 1e6;
    run(state, TEPPO.bolt.interval[0] + 0.1);
    expect(state.projectiles.filter((p) => p.from === 'teppo')).toHaveLength(TEPPO.bolt.count);
    run(state, 2);
    expect(state.player.hp).toBe(1e6 - TEPPO.bolt.damage);
  });

  it('holds its bolts back during a windup', () => {
    const state = fight();
    state.teppo.tetherTimer = 1e6;
    state.teppo.lungeTimer = 0;
    state.teppo.boltTimer = 0.3;
    run(state, TEPPO.lunge.windup - 0.1);
    expect(state.teppo.action?.phase).toBe('windup');
    expect(state.projectiles).toEqual([]);
    run(state, 0.2);
    expect(state.projectiles.length).toBeGreaterThan(0);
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

describe('the retreat', () => {
  it('floors Teppo at ten health, sends him away and keeps the run going', () => {
    const state = fight();
    damageTeppo(state, TEPPO.hp);
    expect(state.teppo.hp).toBe(TEPPO.retreatHp);
    expect(state.teppo.state).toBe('gone');
    expect(state.teppo.tether).toBeNull();
    expect(state.outcome).toBe('playing');
    expect(state.events.some((e) => e.type === 'teppoRetreats')).toBe(true);
    expect(scoreBreakdown(state).boss).toBe(SCORE.boss);
  });

  it('calms the mood and ignores further damage', () => {
    const state = fight();
    damageTeppo(state, TEPPO.hp);
    state.events = [];
    damageTeppo(state, 50);
    expect(state.teppo.hp).toBe(TEPPO.retreatHp);
    expect(state.events).toEqual([]);
    step(state, IDLE, DT);
    expect(state.mood).toBe('calm');
  });

  it('never returns', () => {
    const state = fight();
    damageTeppo(state, TEPPO.hp);
    const at = { ...state.teppo.pos };
    state.time = TIMING.teppoArrival - 1;
    state.player.pos.y = ZONES[3].top + 10;
    state.teppo.tetherTimer = 0;
    state.teppo.boltTimer = 0;
    const seen = run(state, 10);
    expect(state.teppo.state).toBe('gone');
    expect(state.teppo.pos).toEqual(at);
    expect(state.teppo.tether).toBeNull();
    expect(state.projectiles).toEqual([]);
    expect(seen).not.toContain('teppoArrives');
    expect(seen).not.toContain('tether');
  });

  it('clears his bolts and summoned sharks, but not other sharks', () => {
    const state = fight();
    run(state, TEPPO.bolt.interval[0] + 0.1);
    damageTeppo(state, TEPPO.hp / 2 + 1);
    state.enemies.push(spawnEnemy('shark', { x: 8, y: 8 }));
    expect(state.enemies.filter((e) => e.summoned)).toHaveLength(2);
    expect(state.projectiles.some((p) => p.from === 'teppo')).toBe(true);
    damageTeppo(state, TEPPO.hp);
    expect(state.projectiles.some((p) => p.from === 'teppo')).toBe(false);
    expect(state.enemies.map((e) => e.summoned)).toEqual([undefined]);
  });

  it('is reachable with the knife', () => {
    const state = fight();
    state.teppo.tetherTimer = 1e6;
    state.teppo.lungeTimer = 1e6;
    for (let i = 0; i < 1200 && state.teppo.state !== 'gone'; i++) {
      state.teppo.pos = { x: state.player.pos.x + 20, y: state.player.pos.y };
      step(state, { ...IDLE, attack: true }, DT);
    }
    expect(state.teppo.state).toBe('gone');
    expect(state.outcome).toBe('playing');
  });
});
