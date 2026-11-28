import { describe, expect, it } from 'vitest';
import { ENEMIES, PLAYER, TILE } from '../src/sim/config';
import { spawnEnemy } from '../src/sim/enemies';
import { step } from '../src/sim/step';
import { DT, IDLE, arena, setSolid } from './helpers';

describe('minor threats', () => {
  it('jellyfish drifts without chasing', () => {
    const state = arena();
    const jelly = spawnEnemy('jellyfish', { x: 100, y: 400 });
    state.enemies = [jelly];
    for (let i = 0; i < 120; i++) step(state, IDLE, DT);
    expect(jelly.pos.x).toBe(100);
    expect(jelly.pos.y).not.toBe(400);
    expect(Math.abs(jelly.pos.y - 400)).toBeLessThan(30);
    expect(state.mood).toBe('calm');
  });

  it('turtle is passive until the diver comes close, then bites', () => {
    const state = arena();
    const { x, y } = state.player.pos;
    const turtle = spawnEnemy('turtle', { x: x + 100, y });
    state.enemies = [turtle];
    for (let i = 0; i < 120; i++) step(state, IDLE, DT);
    expect(turtle.hostile).toBe(false);
    expect(state.player.hp).toBe(PLAYER.hp);

    turtle.pos = { x: x + 25, y };
    turtle.home = { ...turtle.pos };
    for (let i = 0; i < 60; i++) step(state, IDLE, DT);
    expect(turtle.hostile).toBe(true);
    expect(state.player.hp).toBe(PLAYER.hp - ENEMIES.turtle.damage);
  });

  it('turtle gives up after chasing, goes home and cannot be disturbed for a while', () => {
    const state = arena();
    const { x, y } = state.player.pos;
    const turtle = spawnEnemy('turtle', { x: x + 25, y });
    state.enemies = [turtle];
    for (let i = 0; i < 30; i++) step(state, IDLE, DT);
    expect(turtle.hostile).toBe(true);

    // Keeping the diver within reach would be bitten, so hover just outside it.
    const hover = () => (state.player.pos = { x: turtle.pos.x + 20, y: turtle.pos.y });
    let chased = 0;
    while (turtle.hostile && chased < 600) {
      hover();
      step(state, IDLE, DT);
      chased++;
    }
    expect(chased * DT).toBeLessThanOrEqual(ENEMIES.turtle.giveUp + 0.1);

    for (let i = 0; i < Math.round((ENEMIES.turtle.calmDown - 0.3) / DT); i++) {
      hover();
      step(state, IDLE, DT);
      expect(turtle.hostile).toBe(false);
    }
    for (let i = 0; i < 30; i++) {
      hover();
      step(state, IDLE, DT);
    }
    expect(turtle.hostile).toBe(true);
  });

  it('turtle gives up when it is dragged beyond its leash', () => {
    const state = arena();
    const { x, y } = state.player.pos;
    const turtle = spawnEnemy('turtle', { x: x + 25, y });
    state.enemies = [turtle];
    for (let i = 0; i < 10; i++) step(state, IDLE, DT);
    expect(turtle.hostile).toBe(true);
    turtle.pos.x = turtle.home.x - ENEMIES.turtle.leash - 1;
    step(state, IDLE, DT);
    expect(turtle.hostile).toBe(false);
  });

  it('turtle turns hostile when hit', () => {
    const state = arena();
    const { x, y } = state.player.pos;
    const turtle = spawnEnemy('turtle', { x: x + 100, y });
    state.enemies = [turtle];
    state.player.upgrades.harpoon = true;
    for (let i = 0; i < 30; i++) step(state, { ...IDLE, attack: i === 0 }, DT);
    expect(turtle.hp).toBeLessThan(40);
    expect(turtle.hostile).toBe(true);
  });

  it('shark chases on sight and sets the danger mood, which lingers', () => {
    const state = arena();
    const { x, y } = state.player.pos;
    const shark = spawnEnemy('shark', { x: x + 80, y });
    state.enemies = [shark];
    for (let i = 0; i < 30; i++) step(state, IDLE, DT);
    expect(shark.hostile).toBe(true);
    expect(shark.pos.x).toBeLessThan(x + 80 - 25);
    expect(state.mood).toBe('danger');

    state.enemies = [];
    for (let i = 0; i < 180; i++) step(state, IDLE, DT);
    expect(state.mood).toBe('danger');
    for (let i = 0; i < 90; i++) step(state, IDLE, DT);
    expect(state.mood).toBe('calm');
  });

  it('shark is outpaced by a diver swimming away and gives up beyond its leash', () => {
    const state = arena();
    const { x, y } = state.player.pos;
    const shark = spawnEnemy('shark', { x, y: y - 60 });
    state.enemies = [shark];
    const away = { ...IDLE, moveY: 1 as const };
    step(state, IDLE, DT);
    expect(shark.hostile).toBe(true);
    const gap = state.player.pos.y - shark.pos.y;
    for (let i = 0; i < 120; i++) step(state, away, DT);
    expect(state.player.pos.y - shark.pos.y).toBeGreaterThan(gap);
    state.player.pos.y = shark.pos.y + ENEMIES.shark.leash + 1;
    step(state, IDLE, DT);
    expect(shark.hostile).toBe(false);
    expect(Math.hypot(shark.home.x - shark.pos.x, shark.home.y - shark.pos.y)).toBeLessThan(1);
  });

  it('shark gives up after losing sight of the diver for a few seconds', () => {
    const state = arena();
    const { x, y } = state.player.pos;
    const shark = spawnEnemy('shark', { x: x + 60, y });
    state.enemies = [shark];
    for (let i = 0; i < 6; i++) step(state, IDLE, DT);
    expect(shark.hostile).toBe(true);
    const wall = Math.floor((x + 30) / TILE);
    for (let ty = 0; ty < state.world.height; ty++) setSolid(state, wall, ty);
    for (let i = 0; i < Math.round((ENEMIES.shark.giveUp - 0.3) / DT); i++) step(state, IDLE, DT);
    expect(shark.hostile).toBe(true);
    for (let i = 0; i < 30; i++) step(state, IDLE, DT);
    expect(shark.hostile).toBe(false);
  });

  it('shark does not see through terrain', () => {
    const state = arena();
    const { x, y } = state.player.pos;
    const wall = Math.floor((x + 50) / TILE);
    for (let ty = 0; ty < state.world.height; ty++) setSolid(state, wall, ty);
    const shark = spawnEnemy('shark', { x: x + 100, y });
    state.enemies = [shark];
    for (let i = 0; i < 60; i++) step(state, IDLE, DT);
    expect(shark.hostile).toBe(false);
    expect(state.mood).toBe('calm');
  });

  it('shark never chases longer than its limit, then ignores the diver for a while', () => {
    const state = arena();
    const { x, y } = state.player.pos;
    const shark = spawnEnemy('shark', { x: x + 60, y });
    state.enemies = [shark];
    // An invulnerable diver is never bitten, so the shark keeps chasing until it gives up.
    const chase = () => {
      state.player.invulnerable = 1;
      step(state, IDLE, DT);
    };
    chase();
    expect(shark.hostile).toBe(true);
    let chased = 0;
    while (shark.hostile && chased < 20 * 60) {
      chase();
      chased++;
    }
    expect(chased * DT).toBeLessThanOrEqual(ENEMIES.shark.maxChase + 0.1);

    for (let i = 0; i < Math.round((ENEMIES.shark.calmDown - 0.3) / DT); i++) {
      state.player.pos = { x: shark.pos.x + 30, y: shark.pos.y };
      chase();
      expect(shark.hostile).toBe(false);
    }
    for (let i = 0; i < 30; i++) {
      state.player.pos = { x: shark.pos.x + 30, y: shark.pos.y };
      chase();
    }
    expect(shark.hostile).toBe(true);
  });

  it('shark backs off directly away from the diver after a bite', () => {
    const state = arena();
    const { x, y } = state.player.pos;
    const shark = spawnEnemy('shark', { x: x + 12, y });
    state.enemies = [shark];
    step(state, IDLE, DT);
    expect(state.player.hp).toBe(PLAYER.hp - ENEMIES.shark.damage);
    expect(shark.flee).toBeGreaterThan(0);

    const steps = Math.round((ENEMIES.shark.backOff - 0.2) / DT);
    for (let i = 0; i < steps; i++) {
      const gap = shark.pos.x - x;
      step(state, IDLE, DT);
      expect(shark.pos.x - x).toBeGreaterThanOrEqual(gap);
      expect(shark.pos.y).toBe(y);
    }
    expect(shark.pos.x - x).toBeGreaterThan(ENEMIES.shark.speed * 2);
    expect(state.player.hp).toBe(PLAYER.hp - ENEMIES.shark.damage);
  });

  it('anglerfish lunges at a diver near its lure', () => {
    const state = arena();
    const { x, y } = state.player.pos;
    const angler = spawnEnemy('anglerfish', { x: x + 150, y });
    state.enemies = [angler];
    for (let i = 0; i < 60; i++) step(state, IDLE, DT);
    expect(angler.pos.x).toBe(x + 150);

    angler.pos.x = x + 50;
    for (let i = 0; i < 12; i++) step(state, IDLE, DT);
    expect(angler.hostile).toBe(true);
    expect(angler.pos.x).toBeLessThan(x + 30);
    expect(state.mood).toBe('danger');
    for (let i = 0; i < 30; i++) step(state, IDLE, DT);
    expect(state.player.hp).toBe(PLAYER.hp - ENEMIES.anglerfish.damage);
  });
});
