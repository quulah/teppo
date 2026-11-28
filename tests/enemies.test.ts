import { describe, expect, it } from 'vitest';
import { ARMOUR_FACTOR, ENEMIES, INK, PLAYER, TILE } from '../src/sim/config';
import { spawnEnemy } from '../src/sim/enemies';
import { step } from '../src/sim/step';
import { generateWorld, zoneAt } from '../src/sim/world';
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

  describe('squid', () => {
    function squidAt(dx: number, dy = 0) {
      const state = arena();
      const { x, y } = state.player.pos;
      const squid = spawnEnemy('squid', { x: x + dx, y: y + dy });
      state.enemies = [squid];
      return { state, squid, x, y };
    }

    it('spits aimed ink at its interval and sets the danger mood', () => {
      const { state, squid, x, y } = squidAt(90, 60);
      step(state, IDLE, DT);
      expect(squid.hostile).toBe(true);
      expect(state.events.filter((e) => e.type === 'inkSpit')).toHaveLength(1);
      const [shot] = state.projectiles;
      expect(shot.from).toBe('enemy');
      expect(Math.hypot(shot.vel.x, shot.vel.y)).toBeCloseTo(INK.speed);
      // Aimed at where the diver was at spit time.
      expect(shot.vel.x / shot.vel.y).toBeCloseTo((x - squid.pos.x) / (y - squid.pos.y), 1);
      expect(state.mood).toBe('danger');

      let spits = 0;
      for (let i = 0; i < Math.round(ENEMIES.squid.spitInterval * 2 * 60) + 20; i++) {
        state.player.invulnerable = 1;
        step(state, IDLE, DT);
        spits += state.events.filter((e) => e.type === 'inkSpit').length;
      }
      expect(spits).toBe(2);
    });

    it('does not engage without line of sight or beyond its sight', () => {
      const { state, squid, x } = squidAt(ENEMIES.squid.sight + 20);
      for (let i = 0; i < 120; i++) step(state, IDLE, DT);
      expect(squid.hostile).toBe(false);
      expect(state.projectiles).toHaveLength(0);

      squid.pos = { x: x + 90, y: state.player.pos.y };
      const wall = Math.floor((x + 40) / TILE);
      for (let ty = 0; ty < state.world.height; ty++) setSolid(state, wall, ty);
      for (let i = 0; i < 120; i++) step(state, IDLE, DT);
      expect(squid.hostile).toBe(false);
      expect(state.projectiles).toHaveLength(0);
    });

    it('an ink hit damages the diver and inks them, refreshing rather than stacking', () => {
      const { state, squid, x, y } = squidAt(90);
      for (let i = 0; i < 120 && state.player.inked === 0; i++) step(state, IDLE, DT);
      expect(state.player.inked).toBeGreaterThan(0);
      expect(state.player.hp).toBe(PLAYER.hp - INK.damage);
      expect(state.events).toContainEqual({ type: 'inked', pos: state.player.pos });
      expect(state.player.inked).toBeLessThanOrEqual(INK.duration);

      state.player.inked = 1;
      state.player.invulnerable = 0;
      state.projectiles = [
        { from: 'enemy', pos: { x, y }, vel: { x: 0, y: 0 }, damage: INK.damage, life: 1 },
      ];
      squid.timer = 99;
      step(state, IDLE, DT);
      expect(state.player.inked).toBe(INK.duration);
    });

    it('ink respects armour and invulnerability, and dies on terrain', () => {
      const { state, x, y } = squidAt(90);
      state.player.upgrades.armour = true;
      state.projectiles = [
        { from: 'enemy', pos: { x, y }, vel: { x: 0, y: 0 }, damage: INK.damage, life: 1 },
      ];
      step(state, IDLE, DT);
      expect(state.player.hp).toBeCloseTo(PLAYER.hp - INK.damage * ARMOUR_FACTOR);

      const wall = Math.floor((x + 30) / TILE);
      for (let ty = 0; ty < state.world.height; ty++) setSolid(state, wall, ty);
      state.enemies = [];
      state.projectiles = [
        { from: 'enemy', pos: { x, y }, vel: { x: 95, y: 0 }, damage: INK.damage, life: 2 },
      ];
      state.player.pos.y = y + 100;
      for (let i = 0; i < 30; i++) step(state, IDLE, DT);
      expect(state.projectiles).toHaveLength(0);
    });

    it('body contact does no damage', () => {
      const { state, squid } = squidAt(0);
      squid.timer = 99;
      step(state, IDLE, DT);
      expect(state.player.hp).toBe(PLAYER.hp);
    });

    it('retreats when the diver is too close and approaches when too far', () => {
      const { state, squid, x } = squidAt(50);
      step(state, IDLE, DT);
      expect(squid.pos.x).toBeGreaterThan(x + 50);

      const far = squidAt(140);
      step(far.state, IDLE, DT);
      expect(far.squid.pos.x).toBeLessThan(far.x + 140);
    });

    it('jets away when hit and when the diver comes close', () => {
      const { state, squid } = squidAt(80);
      state.player.upgrades.harpoon = true;
      state.player.facing = 1;
      squid.timer = 99;
      for (let i = 0; i < 60 && squid.hp === ENEMIES.squid.hp; i++)
        step(state, { ...IDLE, attack: i === 0 }, DT);
      expect(squid.hp).toBeLessThan(ENEMIES.squid.hp);
      const hit = squid.pos.x;
      for (let i = 0; i < Math.round(ENEMIES.squid.jetTime / DT); i++) step(state, IDLE, DT);
      expect(squid.pos.x - hit).toBeGreaterThan(ENEMIES.squid.jetSpeed * 0.3);

      const close = squidAt(ENEMIES.squid.jetTrigger - 4);
      close.squid.timer = 99;
      for (let i = 0; i < 20; i++) step(close.state, IDLE, DT);
      expect(close.squid.pos.x - close.x).toBeGreaterThan(ENEMIES.squid.jetTrigger + 10);
    });

    it('the knife kills it and awards points', () => {
      const { state, squid } = squidAt(20);
      squid.timer = 99;
      state.player.facing = 1;
      squid.hp = 1;
      step(state, { ...IDLE, attack: true }, DT);
      expect(state.enemies).toHaveLength(0);
      expect(state.stats.kills).toBe(ENEMIES.squid.points);
    });

    it('spawns only in the Kelp Forest and the Abyss', () => {
      for (let seed = 1; seed <= 8; seed++) {
        const world = generateWorld(seed);
        const zones = world.enemySpawns
          .filter((s) => s.kind === 'squid')
          .map((s) => zoneAt(world, s.pos.y));
        expect(zones.filter((z) => z === 'kelp').length).toBeGreaterThan(0);
        expect(zones.filter((z) => z === 'abyss').length).toBeGreaterThan(0);
        expect(zones.every((z) => z === 'kelp' || z === 'abyss')).toBe(true);
      }
    });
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
