import { describe, expect, it } from 'vitest';
import { PLAYER, TILE } from '../src/sim/config';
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
    for (let i = 0; i < 120; i++) step(state, IDLE, DT);
    expect(turtle.hostile).toBe(true);
    expect(state.player.hp).toBeLessThan(PLAYER.hp);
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
    const shark = spawnEnemy('shark', { x: x + 100, y });
    state.enemies = [shark];
    for (let i = 0; i < 30; i++) step(state, IDLE, DT);
    expect(shark.hostile).toBe(true);
    expect(shark.pos.x).toBeLessThan(x + 100 - 30);
    expect(state.mood).toBe('danger');

    state.enemies = [];
    for (let i = 0; i < 180; i++) step(state, IDLE, DT);
    expect(state.mood).toBe('danger');
    for (let i = 0; i < 90; i++) step(state, IDLE, DT);
    expect(state.mood).toBe('calm');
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
    expect(state.player.hp).toBe(PLAYER.hp - 22);
  });
});
