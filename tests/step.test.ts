import { describe, expect, it } from 'vitest';
import {
  ENEMIES,
  HARPOON,
  KNIFE,
  PLAYER,
  TEPPO,
  TILE,
  TIMING,
  TREASURE,
  WORLD,
} from '../src/sim/config';
import { spawnEnemy } from '../src/sim/enemies';
import { createRng } from '../src/sim/rng';
import { createGame, step } from '../src/sim/step';
import type { GameState, Input } from '../src/sim/types';
import { DT, IDLE, arena, setSolid } from './helpers';

function run(state: GameState, input: Input, seconds: number): void {
  for (let i = 0; i < Math.round(seconds / DT); i++) step(state, input, DT);
}

describe('determinism', () => {
  it('gives identical state for the same seed and inputs', () => {
    const play = () => {
      const state = createGame(42);
      const rng = createRng(99);
      const pick = () => (Math.floor(rng() * 3) - 1) as -1 | 0 | 1;
      for (let i = 0; i < 6000; i++) {
        const moveY = rng() < 0.6 ? 1 : pick();
        step(
          state,
          { moveX: pick(), moveY, attack: rng() < 0.5, useSalve: false, interact: false },
          DT,
        );
      }
      return state;
    };
    expect(play()).toEqual(play());
  });
});

describe('movement', () => {
  it('stops at terrain and slides along it', () => {
    const state = arena();
    for (let ty = 0; ty < state.world.height; ty++) setSolid(state, 10, ty);
    state.player.pos = { x: 200, y: 400 };
    run(state, { ...IDLE, moveX: -1, moveY: 1 }, 2);
    const edge = 11 * TILE + PLAYER.radius;
    expect(state.player.pos.x).toBeGreaterThanOrEqual(edge);
    expect(state.player.pos.x).toBeLessThan(edge + 2);
    expect(state.player.pos.y).toBeGreaterThan(480);
    expect(state.player.facing).toBe(-1);
  });

  it('tracks the deepest point reached', () => {
    const state = arena();
    run(state, { ...IDLE, moveY: 1 }, 1);
    run(state, { ...IDLE, moveY: -1 }, 1);
    expect(state.player.maxDepth).toBeCloseTo(400 + PLAYER.speed, 0);
  });
});

describe('oxygen', () => {
  it('drains while diving and warns once when low', () => {
    const state = arena();
    run(state, IDLE, 1);
    expect(state.player.oxygen).toBeCloseTo(PLAYER.oxygen - PLAYER.oxygenDrain, 5);

    state.player.oxygen = PLAYER.oxygen * PLAYER.lowOxygenFraction + 0.01;
    let warnings = 0;
    for (let i = 0; i < 120; i++) {
      step(state, IDLE, DT);
      warnings += state.events.filter((e) => e.type === 'lowOxygen').length;
    }
    expect(warnings).toBe(1);
  });

  it('refills rapidly inside an air pocket', () => {
    const state = arena();
    state.world.airPockets = [{ pos: { ...state.player.pos }, radius: 14 }];
    state.player.oxygen = 20;
    run(state, IDLE, 1.5);
    expect(state.player.oxygen).toBe(state.player.oxygenMax);
  });

  it('suffocates the diver at zero oxygen until death', () => {
    const state = arena();
    state.player.oxygen = 0;
    run(state, IDLE, 1);
    expect(state.player.hp).toBeCloseTo(PLAYER.hp - PLAYER.suffocation, 5);
    for (let i = 0; i < 20 / DT && state.outcome === 'playing'; i++) step(state, IDLE, DT);
    expect(state.outcome).toBe('dead');
    expect(state.events.some((e) => e.type === 'defeat')).toBe(true);

    const time = state.time;
    step(state, IDLE, DT);
    expect(state.time).toBe(time);
    expect(state.events).toEqual([]);
  });
});

describe('gathering', () => {
  it('collects a touched node into the inventory and the score', () => {
    const state = arena();
    state.nodes = [
      { kind: 'shell', pos: { ...state.player.pos } },
      { kind: 'pearl', pos: { x: 100, y: 100 } },
    ];
    step(state, IDLE, DT);
    expect(state.nodes.map((n) => n.kind)).toEqual(['pearl']);
    expect(state.player.inventory.shell).toBe(1);
    expect(state.stats.treasure).toBe(TREASURE.shell);
    expect(state.events.some((e) => e.type === 'collect')).toBe(true);
  });
});

describe('attack', () => {
  it('knifes an enemy in front, knocking it back, and not one behind', () => {
    const state = arena();
    const { x, y } = state.player.pos;
    const front = spawnEnemy('turtle', { x: x + 16, y });
    const behind = spawnEnemy('turtle', { x: x - 16, y });
    state.enemies = [front, behind];
    step(state, { ...IDLE, attack: true }, DT);
    expect(front.hp).toBe(40 - KNIFE.damage);
    expect(front.pos.x).toBeGreaterThan(x + 16);
    expect(behind.hp).toBe(40);
    expect(state.player.attackCooldown).toBeGreaterThan(0);

    step(state, { ...IDLE, attack: true }, DT);
    expect(front.hp).toBe(40 - KNIFE.damage);
  });

  it('awards points for a kill', () => {
    const state = arena();
    const { x, y } = state.player.pos;
    state.enemies = [spawnEnemy('jellyfish', { x: x + 14, y })];
    step(state, { ...IDLE, attack: true }, DT);
    expect(state.enemies).toEqual([]);
    expect(state.stats.kills).toBe(100);
    expect(state.events.some((e) => e.type === 'kill')).toBe(true);
  });

  it('fires a harpoon once the gun is owned', () => {
    const state = arena();
    const { x, y } = state.player.pos;
    const shark = spawnEnemy('shark', { x: x + 150, y });
    shark.stun = 10;
    state.enemies = [shark];
    state.player.upgrades.harpoon = true;
    state.player.ammo = 1;
    step(state, { ...IDLE, attack: true }, DT);
    expect(state.projectiles).toHaveLength(1);
    run(state, IDLE, 1);
    expect(shark.hp).toBe(ENEMIES.shark.hp - HARPOON.damage);
    expect(state.projectiles).toEqual([]);
  });

  describe('harpoon ammunition', () => {
    function armed(ammo: number) {
      const state = arena();
      state.player.upgrades.harpoon = true;
      state.player.ammo = ammo;
      return state;
    }

    it('costs a bolt per shot', () => {
      const state = armed(2);
      step(state, { ...IDLE, attack: true }, DT);
      expect(state.player.ammo).toBe(1);
      expect(state.events).toContainEqual(
        expect.objectContaining({ type: 'attack', weapon: 'harpoon' }),
      );
    });

    it('falls back to the knife when empty', () => {
      const state = armed(1);
      step(state, { ...IDLE, attack: true }, DT);
      expect(state.player.ammo).toBe(0);
      expect(state.projectiles).toHaveLength(1);
      run(state, IDLE, HARPOON.cooldown + 0.1);
      step(state, { ...IDLE, attack: true }, DT);
      expect(state.events).toContainEqual(
        expect.objectContaining({ type: 'attack', weapon: 'knife' }),
      );
      expect(state.player.ammo).toBe(0);
    });

    it('starts the game empty', () => {
      expect(createGame(1).player.ammo).toBe(0);
    });
  });

  describe('harpoon aim', () => {
    function armed() {
      const state = arena();
      state.player.upgrades.harpoon = true;
      state.player.ammo = 5;
      return state;
    }

    it('fires along facing by default', () => {
      const state = armed();
      step(state, { ...IDLE, attack: true }, DT);
      expect(state.projectiles[0].vel).toEqual({ x: HARPOON.speed, y: 0 });
    });

    it('fires up after swimming up', () => {
      const state = armed();
      step(state, { ...IDLE, moveY: -1 }, DT);
      step(state, { ...IDLE, attack: true }, DT);
      expect(state.projectiles[0].vel.x).toBeCloseTo(0);
      expect(state.projectiles[0].vel.y).toBeCloseTo(-HARPOON.speed);
    });

    it('fires diagonally at the same speed', () => {
      const state = armed();
      step(state, { ...IDLE, moveX: -1, moveY: 1 }, DT);
      step(state, { ...IDLE, attack: true }, DT);
      const { vel } = state.projectiles[0];
      expect(vel.x).toBeLessThan(0);
      expect(vel.y).toBeGreaterThan(0);
      expect(Math.hypot(vel.x, vel.y)).toBeCloseTo(HARPOON.speed);
    });

    it('keeps the knife in front along facing', () => {
      const state = arena();
      const { x, y } = state.player.pos;
      state.enemies = [spawnEnemy('jellyfish', { x: x + 14, y })];
      step(state, { ...IDLE, moveY: -1, attack: true }, DT);
      expect(state.player.aim.y).toBe(-1);
      expect(state.enemies).toEqual([]);
    });
  });
});

describe('damage', () => {
  it('grants a short invulnerability window after a hit', () => {
    const state = arena();
    state.enemies = [spawnEnemy('jellyfish', { ...state.player.pos })];
    step(state, IDLE, DT);
    expect(state.player.hp).toBe(PLAYER.hp - 8);
    expect(state.events.some((e) => e.type === 'hurt')).toBe(true);
    run(state, IDLE, 0.5);
    expect(state.player.hp).toBe(PLAYER.hp - 8);
    run(state, IDLE, 0.5);
    expect(state.player.hp).toBe(PLAYER.hp - 16);
  });

  it('is reduced by shell armour', () => {
    const state = arena();
    state.player.upgrades.armour = true;
    state.enemies = [spawnEnemy('jellyfish', { ...state.player.pos })];
    step(state, IDLE, DT);
    expect(state.player.hp).toBeCloseTo(PLAYER.hp - 8 * 0.6, 5);
  });
});

describe('deep gate', () => {
  const down: Input = { ...IDLE, moveY: 1 };

  function nearGate(): GameState {
    const state = arena();
    state.player.pos = { x: 240, y: WORLD.gateDepth - 10 };
    state.world.airPockets = [{ pos: { ...state.player.pos }, radius: 1e6 }];
    return state;
  }

  it('stops a diver without the lamp at the gate but lets them slide and rise', () => {
    const state = nearGate();
    run(state, down, 1);
    expect(state.player.pos.y).toBeLessThanOrEqual(WORLD.gateDepth);
    expect(state.player.pos.y).toBeGreaterThan(WORLD.gateDepth - 1);
    const x = state.player.pos.x;
    run(state, { ...down, moveX: 1 }, 0.5);
    expect(state.player.pos.x).toBeGreaterThan(x);
    expect(state.player.pos.y).toBeLessThanOrEqual(WORLD.gateDepth);
    run(state, { ...IDLE, moveY: -1 }, 0.5);
    expect(state.player.pos.y).toBeLessThan(WORLD.gateDepth - 20);
  });

  it('lets a diver with the lamp swim past the gate', () => {
    const state = nearGate();
    state.player.upgrades.lamp = true;
    run(state, down, 1);
    expect(state.player.pos.y).toBeGreaterThan(WORLD.gateDepth + 50);
  });

  it('does not stop Teppo rising to a diver above the gate', () => {
    const state = nearGate();
    state.time = TIMING.teppoArrival;
    step(state, IDLE, DT);
    expect(state.teppo.state).toBe('rising');
    run(state, IDLE, 10);
    expect(state.teppo.state).toBe('fighting');
    expect(state.teppo.pos.y).toBeLessThan(WORLD.gateDepth + TEPPO.arriveDistance + 1);
  });
});
