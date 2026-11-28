import { describe, expect, it } from 'vitest';
import { ARMOUR_FACTOR, ENEMIES, INK, PLAYER, TILE, TIMING } from '../src/sim/config';
import { damageEnemy, spawnEnemy } from '../src/sim/enemies';
import { step } from '../src/sim/step';
import type { GameState, InkCloud, Input, Vec } from '../src/sim/types';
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
    state.player.ammo = 1;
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
    const linger = Math.round(TIMING.dangerLinger / DT);
    for (let i = 0; i < linger - 10; i++) step(state, IDLE, DT);
    expect(state.mood).toBe('danger');
    for (let i = 0; i < 20; i++) step(state, IDLE, DT);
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
  });

  describe('shark territory', () => {
    const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);

    it('never chases beyond its territory', () => {
      const state = arena();
      const { x, y } = state.player.pos;
      const shark = spawnEnemy('shark', { x: x - 80, y });
      state.enemies = [shark];
      let farthest = 0;
      for (let i = 0; i < 20 * 60; i++) {
        state.player.invulnerable = 1;
        step(state, { ...IDLE, moveX: 1 }, DT);
        farthest = Math.max(farthest, distance(shark.pos, shark.spawn));
      }
      expect(farthest).toBeGreaterThan(ENEMIES.shark.territory - 10);
      expect(farthest).toBeLessThanOrEqual(ENEMIES.shark.territory + 1);
      expect(shark.spawn).toEqual({ x: x - 80, y });
    });

    it('does not take the bait while the diver stays outside its territory', () => {
      const state = arena();
      const { x, y } = state.player.pos;
      const shark = spawnEnemy('shark', { x: x - ENEMIES.shark.territory - 30, y });
      state.enemies = [shark];
      shark.pos.x += 100;
      for (let i = 0; i < 60; i++) step(state, IDLE, DT);
      expect(shark.hostile).toBe(false);
    });

    it('swims back to its spawn after giving up and resumes patrolling there', () => {
      const state = arena();
      const { x, y } = state.player.pos;
      const shark = spawnEnemy('shark', { x: x - 80, y });
      state.enemies = [shark];
      for (let i = 0; i < 100; i++) step(state, { ...IDLE, moveX: 1 }, DT);
      expect(shark.hostile).toBe(true);
      state.player.pos = { x: x + 600, y: y + 600 };
      step(state, IDLE, DT);
      expect(shark.hostile).toBe(false);
      expect(distance(shark.pos, shark.spawn)).toBeGreaterThan(ENEMIES.shark.patrolRange + 10);

      for (let i = 0; i < 20 * 60; i++) step(state, IDLE, DT);
      expect(Math.abs(shark.pos.y - shark.spawn.y)).toBeLessThan(2);
      expect(Math.abs(shark.pos.x - shark.spawn.x)).toBeLessThanOrEqual(
        ENEMIES.shark.patrolRange + 2,
      );
      expect(shark.home).toEqual(shark.spawn);
    });

    it('re-homes where it is when blocked on the way back', () => {
      const state = arena();
      state.player.pos = { x: 400, y: 1000 };
      const spawn = { x: 240, y: 300 };
      const shark = spawnEnemy('shark', spawn);
      shark.pos = { x: 240, y: 360 };
      state.enemies = [shark];
      const wall = Math.floor(330 / TILE);
      for (let tx = 0; tx < state.world.width; tx++) setSolid(state, tx, wall);

      for (let i = 0; i < 60; i++) step(state, IDLE, DT);
      expect(shark.home).toEqual(spawn);
      for (let i = 0; i < Math.round((ENEMIES.shark.stallTime + 0.5) / DT); i++)
        step(state, IDLE, DT);
      expect(shark.home.y).toBeCloseTo(shark.pos.y, 0);
      expect(shark.home.y).toBeGreaterThan(spawn.y + 20);
      expect(shark.spawn).toEqual(spawn);
    });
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

  describe('shark chewing', () => {
    const contact = ENEMIES.shark.radius + PLAYER.radius;

    function chewing() {
      const state = arena();
      const { x, y } = state.player.pos;
      const shark = spawnEnemy('shark', { x: x + 12, y });
      state.enemies = [shark];
      return { state, shark, x, y };
    }

    it('keeps biting at the invulnerability interval without backing off', () => {
      const { state, shark, x, y } = chewing();
      state.player.hp = 10000;
      let bites = 0;
      let hp = state.player.hp;
      for (let i = 0; i < Math.round(6 / DT); i++) {
        step(state, IDLE, DT);
        if (state.player.hp < hp) bites++;
        hp = state.player.hp;
        expect(Math.hypot(shark.pos.x - x, shark.pos.y - y)).toBeLessThanOrEqual(contact);
        expect(shark.flee).toBe(0);
        expect(shark.hostile).toBe(true);
      }
      expect(bites).toBeGreaterThanOrEqual(6);
    });

    it('never gives up while bites keep landing', () => {
      const { state, shark } = chewing();
      state.player.hp = 10000;
      for (let i = 0; i < Math.round(20 / DT); i++) {
        step(state, IDLE, DT);
        expect(shark.hostile).toBe(true);
      }
    });

    it('loses interest once the diver swims away', () => {
      const { state, shark } = chewing();
      state.player.hp = 10000;
      for (let i = 0; i < Math.round(2 / DT); i++) step(state, IDLE, DT);
      const away: Input = { ...IDLE, moveX: -1 };
      let t = 0;
      while (shark.hostile && t < 20 / DT) {
        step(state, away, DT);
        t++;
      }
      expect(shark.hostile).toBe(false);
      expect(t * DT).toBeLessThanOrEqual(ENEMIES.shark.maxChase);
      const gap = Math.abs(shark.pos.x - shark.spawn.x);
      for (let i = 0; i < Math.round(3 / DT); i++) step(state, IDLE, DT);
      expect(Math.abs(shark.pos.x - shark.spawn.x)).toBeLessThan(gap);
    });

    it.each([
      ['knife', 14, 3],
      ['harpoon', 36, 1],
    ])('dies to the %s while chewing', (_name, damage, blows) => {
      const { state, shark } = chewing();
      state.player.hp = 10000;
      for (let i = 0; i < blows; i++) {
        step(state, IDLE, DT);
        damageEnemy(state, shark, damage, 1);
        shark.stun = 0;
      }
      expect(state.enemies).not.toContain(shark);
    });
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
      expect(state.projectiles).toHaveLength(0);
      const [cloud] = state.inkClouds;
      expect(Math.hypot(cloud.vel.x, cloud.vel.y)).toBeCloseTo(INK.speed - INK.drag * DT, 0);
      // Aimed at where the diver was at spit time.
      expect(cloud.vel.x / cloud.vel.y).toBeCloseTo((x - squid.pos.x) / (y - squid.pos.y), 1);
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
      expect(state.inkClouds).toHaveLength(0);

      squid.pos = { x: x + 90, y: state.player.pos.y };
      const wall = Math.floor((x + 40) / TILE);
      for (let ty = 0; ty < state.world.height; ty++) setSolid(state, wall, ty);
      for (let i = 0; i < 120; i++) step(state, IDLE, DT);
      expect(squid.hostile).toBe(false);
      expect(state.inkClouds).toHaveLength(0);
    });

    function addCloud(state: GameState, pos: Vec, vel: Vec = { x: 0, y: 0 }, radius = 10) {
      const cloud: InkCloud = {
        pos: { ...pos },
        vel: { ...vel },
        radius,
        radiusStart: radius,
        radiusEnd: radius,
        age: 0,
        life: INK.life,
        hit: false,
      };
      state.inkClouds.push(cloud);
      return cloud;
    }

    it('its cloud expands, slows and dissipates', () => {
      const { state, squid, x, y } = squidAt(90);
      step(state, IDLE, DT);
      const [cloud] = state.inkClouds;
      expect(cloud.radius).toBeCloseTo(INK.radiusStart, 0);
      squid.timer = 99;
      state.player.pos = { x, y: y + 400 };

      for (let i = 0; i < Math.round(INK.growTime / DT); i++) step(state, IDLE, DT);
      expect(cloud.radius).toBeCloseTo(INK.radiusEnd, 1);
      for (let i = 0; i < Math.round((INK.life - INK.growTime - 0.1) / DT); i++)
        step(state, IDLE, DT);
      expect(cloud.radius).toBe(INK.radiusEnd);
      expect(Math.hypot(cloud.vel.x, cloud.vel.y)).toBeGreaterThan(15);
      expect(Math.hypot(cloud.vel.x, cloud.vel.y)).toBeLessThan(30);
      expect(state.inkClouds).toContain(cloud);
      for (let i = 0; i < 12; i++) step(state, IDLE, DT);
      expect(state.inkClouds).toHaveLength(0);
    });

    it('a cloud damages and inks the diver once, refreshing rather than stacking', () => {
      const { state, squid, x, y } = squidAt(90);
      squid.timer = 99;
      addCloud(state, { x, y });
      step(state, IDLE, DT);
      expect(state.player.hp).toBe(PLAYER.hp - INK.damage);
      expect(state.player.inked).toBe(INK.duration);
      expect(state.events).toContainEqual({ type: 'inked', pos: state.player.pos });

      state.player.invulnerable = 0;
      state.player.inked = 1;
      step(state, IDLE, DT);
      expect(state.player.hp).toBe(PLAYER.hp - INK.damage);
      expect(state.player.inked).toBeCloseTo(1 - DT);
      expect(state.events.filter((e) => e.type === 'inked')).toHaveLength(0);

      addCloud(state, { x, y });
      step(state, IDLE, DT);
      expect(state.player.inked).toBe(INK.duration);
      expect(state.player.hp).toBe(PLAYER.hp - 2 * INK.damage);
    });

    it('a squid gush reaches a diver who stands still', () => {
      const { state } = squidAt(90);
      for (let i = 0; i < 180 && state.player.inked === 0; i++) step(state, IDLE, DT);
      expect(state.player.inked).toBeGreaterThan(0);
      expect(state.player.hp).toBe(PLAYER.hp - INK.damage);
    });

    it('a diver outside the cloud takes nothing', () => {
      const { state, squid, x, y } = squidAt(90);
      squid.timer = 99;
      const radius = 10;
      addCloud(state, { x: x + radius + PLAYER.radius + 1, y }, undefined, radius);
      for (let i = 0; i < 30; i++) step(state, IDLE, DT);
      expect(state.player.hp).toBe(PLAYER.hp);
      expect(state.player.inked).toBe(0);
    });

    it('cloud ink respects armour and invulnerability', () => {
      const { state, squid, x, y } = squidAt(90);
      squid.timer = 99;
      state.player.invulnerable = 1;
      addCloud(state, { x, y });
      step(state, IDLE, DT);
      expect(state.player.hp).toBe(PLAYER.hp);
      expect(state.player.inked).toBe(INK.duration);

      state.player.invulnerable = 0;
      state.player.upgrades.armour = true;
      addCloud(state, { x, y });
      step(state, IDLE, DT);
      expect(state.player.hp).toBeCloseTo(PLAYER.hp - INK.damage * ARMOUR_FACTOR);
    });

    it('terrain stops a cloud without removing it', () => {
      const { state, x, y } = squidAt(90);
      state.enemies = [];
      const wall = Math.floor((x + 30) / TILE);
      for (let ty = 0; ty < state.world.height; ty++) setSolid(state, wall, ty);
      const cloud = addCloud(state, { x, y }, { x: INK.speed, y: 0 });
      state.player.pos.y = y + 100;
      for (let i = 0; i < 60; i++) step(state, IDLE, DT);
      expect(state.inkClouds).toContain(cloud);
      expect(cloud.vel).toEqual({ x: 0, y: 0 });
      expect(cloud.pos.x).toBeLessThan(wall * TILE);
      expect(cloud.pos.x).toBeGreaterThan(x + 10);
    });

    it('body contact does no damage beyond the jet cloud it leaves', () => {
      const { state, squid } = squidAt(0);
      squid.timer = 99;
      step(state, IDLE, DT);
      expect(state.player.hp).toBe(PLAYER.hp - INK.damage);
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
      state.player.ammo = 1;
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

    it('leaves exactly one stationary cloud per jet', () => {
      const { state, squid, x, y } = squidAt(ENEMIES.squid.jetTrigger - 4);
      squid.timer = 99;
      const start = { ...squid.pos };
      for (let i = 0; i < Math.round(ENEMIES.squid.jetTime / DT) + 10; i++) step(state, IDLE, DT);
      expect(squid.pos.x).toBeGreaterThan(start.x + 40);
      expect(state.inkClouds).toHaveLength(1);
      const [cloud] = state.inkClouds;
      expect(cloud.pos.x).toBeCloseTo(start.x, 0);
      expect(cloud.pos.y).toBe(start.y);
      expect(cloud.vel).toEqual({ x: 0, y: 0 });
      expect(cloud.radiusStart).toBe(INK.jetCloud.radiusStart);
      expect(cloud.radiusEnd).toBe(INK.jetCloud.radiusEnd);
      expect(cloud.life).toBe(INK.jetCloud.life);
      expect(state.player.pos).toEqual({ x, y });
    });

    it('leaves a cloud when hit, once even if hit again mid-jet', () => {
      const { state, squid } = squidAt(80);
      squid.timer = 99;
      state.player.upgrades.harpoon = true;
      state.player.ammo = 1;
      for (let i = 0; i < 20; i++) step(state, { ...IDLE, attack: i === 0 }, DT);
      expect(squid.hp).toBeLessThan(ENEMIES.squid.hp);
      expect(state.inkClouds).toHaveLength(1);
      damageEnemy(state, squid, 1, 1);
      expect(state.inkClouds).toHaveLength(1);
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

  it('anglerfish winds up, then lunges at a diver near its lure', () => {
    const state = arena();
    const { x, y } = state.player.pos;
    const angler = spawnEnemy('anglerfish', { x: x + 150, y });
    state.enemies = [angler];
    for (let i = 0; i < 60; i++) step(state, IDLE, DT);
    expect(angler.pos.x).toBe(x + 150);

    angler.pos.x = x + 50;
    step(state, IDLE, DT);
    expect(state.events.some((e) => e.type === 'anglerWindup')).toBe(true);
    expect(angler.hostile).toBe(false);
    expect(state.mood).toBe('danger');
    const windupSteps = Math.round(ENEMIES.anglerfish.windup / DT);
    for (let i = 0; i < windupSteps - 2; i++) step(state, IDLE, DT);
    // Held its ground, apart from drawing back a little.
    expect(angler.hostile).toBe(false);
    expect(angler.pos.x).toBeGreaterThan(x + 50);
    expect(angler.pos.x).toBeLessThan(
      x + 50 + ENEMIES.anglerfish.windupRecoil * ENEMIES.anglerfish.windup + 0.5,
    );
    expect(state.player.hp).toBe(PLAYER.hp);

    for (let i = 0; i < 14; i++) step(state, IDLE, DT);
    expect(angler.hostile).toBe(true);
    expect(angler.pos.x).toBeLessThan(x + 30);
    for (let i = 0; i < 30; i++) step(state, IDLE, DT);
    expect(state.player.hp).toBe(PLAYER.hp - ENEMIES.anglerfish.damage);
  });

  it('a diver who swims aside as the windup begins dodges the lunge', () => {
    const state = arena();
    const { x, y } = state.player.pos;
    const angler = spawnEnemy('anglerfish', { x: x + 50, y });
    state.enemies = [angler];
    step(state, IDLE, DT);
    expect(angler.windup).toBeGreaterThan(0);
    const aside = { ...IDLE, moveY: 1 as const };
    let lunged = false;
    for (let i = 0; i < 90; i++) {
      step(state, aside, DT);
      lunged ||= angler.hostile;
    }
    expect(lunged).toBe(true);
    expect(state.player.hp).toBe(PLAYER.hp);
  });

  it('anglerfish finishes its windup and lunges even if the diver leaves range', () => {
    const state = arena();
    const { x, y } = state.player.pos;
    const angler = spawnEnemy('anglerfish', { x: x + 50, y });
    state.enemies = [angler];
    step(state, IDLE, DT);
    expect(angler.windup).toBeGreaterThan(0);
    state.player.pos = { x, y: y + 200 };
    for (let i = 0; i < Math.round(ENEMIES.anglerfish.windup / DT) + 2; i++) step(state, IDLE, DT);
    expect(angler.hostile).toBe(true);
    expect(angler.vel.x).toBeLessThan(0);
    expect(angler.vel.y).toBe(0);
  });

  it('anglerfish keeps the danger mood between lunges while the diver stays at its lure', () => {
    const state = arena();
    state.player.hp = 1e6;
    state.world.airPockets = [{ pos: { ...state.player.pos }, radius: 1000 }];
    const { x, y } = state.player.pos;
    const angler = spawnEnemy('anglerfish', { x: x + 50, y });
    state.enemies = [angler];
    step(state, IDLE, DT);
    let lunges = 0;
    let wasHostile = angler.hostile;
    for (let i = 0; i < 6 / DT; i++) {
      step(state, IDLE, DT);
      if (angler.hostile && !wasHostile) lunges++;
      wasHostile = angler.hostile;
      expect(state.mood).toBe('danger');
    }
    expect(lunges).toBeGreaterThan(1);
  });

  it('a resting anglerfish at its lure counts as a threat, one out of reach does not', () => {
    const state = arena();
    const { x, y } = state.player.pos;
    const angler = spawnEnemy('anglerfish', { x: x + ENEMIES.anglerfish.trigger - 10, y });
    angler.timer = 100;
    state.enemies = [angler];
    step(state, IDLE, DT);
    expect(angler.hostile).toBe(false);
    expect(state.mood).toBe('danger');

    const far = arena();
    const resting = spawnEnemy('anglerfish', {
      x: far.player.pos.x + ENEMIES.anglerfish.trigger + 10,
      y: far.player.pos.y,
    });
    resting.timer = 100;
    far.enemies = [resting];
    step(far, IDLE, DT);
    expect(far.mood).toBe('calm');
  });
});
