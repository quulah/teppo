import { describe, expect, it } from 'vitest';
import { applyCheat } from '../src/sim/cheat';
import { AMMO, PLAYER, TANK_BONUS, TILE, WARD_CHARGES, WORLD } from '../src/sim/config';
import { createGame, step } from '../src/sim/step';
import type { Input, Resource, Upgrade } from '../src/sim/types';
import { isSolid, reachable } from '../src/sim/world';
import { DT, IDLE } from './helpers';

const DOWN: Input = { ...IDLE, moveY: 1 };

describe('cheat loadout', () => {
  it('grants everything and marks the run', () => {
    const state = createGame(3);
    state.player.hp = 10;
    state.player.oxygen = 5;
    state.player.salves = 0;
    state.player.inventory.shell = 50;
    applyCheat(state);
    const p = state.player;
    for (const id of Object.keys(p.upgrades) as Upgrade[]) expect(p.upgrades[id]).toBe(true);
    for (const r of Object.keys(p.inventory) as Resource[])
      expect(p.inventory[r]).toBeGreaterThanOrEqual(20);
    expect(p.inventory.shell).toBe(50);
    expect(p.wardCharges).toBe(WARD_CHARGES);
    expect(p.ammo).toBe(AMMO.cap);
    expect(p.salves).toBeGreaterThanOrEqual(5);
    expect(p.hp).toBe(PLAYER.hp);
    expect(p.oxygenMax).toBe(PLAYER.oxygen + TANK_BONUS);
    expect(p.oxygen).toBe(p.oxygenMax);
    expect(state.cheated).toBe(true);
    expect(state.stats.deeds).toBe(0);
    expect(createGame(3).cheated).toBe(false);
  });

  it('is idempotent and keeps an already fitted tank from stacking', () => {
    const state = createGame(4);
    state.player.upgrades.tank = true;
    state.player.oxygenMax += TANK_BONUS;
    applyCheat(state);
    applyCheat(state);
    expect(state.player.oxygenMax).toBe(PLAYER.oxygen + TANK_BONUS);
  });

  it('parks the diver in reachable open water just above the gate, then swims past it', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const state = createGame(seed);
      state.player.invulnerable = 2;
      applyCheat(state);
      const p = state.player;
      const seen = reachable(state.world, state.world.start);
      expect(isSolid(state.world, p.pos.x, p.pos.y), `seed ${seed}`).toBe(false);
      expect(
        seen[Math.floor(p.pos.y / TILE) * state.world.width + Math.floor(p.pos.x / TILE)],
      ).toBe(1);
      expect(p.pos.y).toBeLessThan(WORLD.gateDepth);
      expect(p.pos.y).toBeGreaterThan(WORLD.gateDepth - 100);
      expect(p.maxDepth).toBe(p.pos.y);
      expect(p.invulnerable).toBe(0);
      expect(p.vel).toEqual({ x: 0, y: 0 });

      // Open a shaft below the diver so only the gate, not the cave wall, could stop the dive.
      const tx = Math.floor(p.pos.x / TILE);
      const ty = Math.floor(p.pos.y / TILE);
      for (let y = ty; y < ty + 8; y++) state.world.tiles[y * state.world.width + tx] = 0;
      state.enemies = [];
      for (let i = 0; i < 120; i++) step(state, DOWN, DT);
      expect(p.pos.y, `seed ${seed}`).toBeGreaterThan(WORLD.gateDepth + 1);
    }
  });

  it('leaves the run outcome alone', () => {
    const state = createGame(5);
    applyCheat(state);
    expect(state.outcome).toBe('playing');
    step(state, IDLE, DT);
    expect(state.outcome).toBe('playing');
  });
});
