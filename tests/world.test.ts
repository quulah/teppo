import { describe, expect, it } from 'vitest';
import { LAIR, TILE, WORLD, ZONES } from '../src/sim/config';
import { generateWorld, isSolid, reachable, zoneAt } from '../src/sim/world';

describe('world generation', () => {
  it('always leaves a path from the start to the lair', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const world = generateWorld(seed);
      const seen = reachable(world, world.start);
      const lair = ZONES[ZONES.length - 1];
      const tx = Math.floor(world.width / 2);
      const ty = Math.floor((lair.top + lair.bottom) / 2 / TILE);
      expect(seen[ty * world.width + tx], `seed ${seed}`).toBe(1);
    }
  });

  it('puts the pearl and the cage on reachable lair floor, a little apart', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const world = generateWorld(seed);
      const seen = reachable(world, world.start);
      const { pearl, cage } = world.lair;
      expect(Math.hypot(pearl.x - cage.x, pearl.y - cage.y)).toBe(LAIR.separation);
      for (const pos of [pearl, cage]) {
        expect(zoneAt(world, pos.y)).toBe('lair');
        expect(seen[Math.floor(pos.y / TILE) * world.width + Math.floor(pos.x / TILE)]).toBe(1);
      }
    }
  });

  it('gives the same world for the same seed and a different one otherwise', () => {
    expect(generateWorld(7)).toEqual(generateWorld(7));
    expect(generateWorld(7).tiles).not.toEqual(generateWorld(8).tiles);
  });

  it('places everything on reachable free tiles', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const world = generateWorld(seed);
      const seen = reachable(world, world.start);
      const spots = [
        ...world.airPockets.map((a) => a.pos),
        ...world.nodeSpawns.map((n) => n.pos),
        ...world.enemySpawns.map((e) => e.pos),
      ];
      for (const pos of spots) {
        expect(isSolid(world, pos.x, pos.y)).toBe(false);
        expect(seen[Math.floor(pos.y / TILE) * world.width + Math.floor(pos.x / TILE)]).toBe(1);
      }
    }
  });

  it('keeps scrap, pearl and anglerfish out of the zones above their own', () => {
    const world = generateWorld(3);
    for (const node of world.nodeSpawns)
      if (node.kind === 'scrap' || node.kind === 'pearl')
        expect(zoneAt(world, node.pos.y)).not.toBe('shallows');
    for (const enemy of world.enemySpawns)
      if (enemy.kind === 'anglerfish') expect(zoneAt(world, enemy.pos.y)).toBe('abyss');
    const pearls = world.nodeSpawns.filter((n) => n.kind === 'pearl').length;
    for (const kind of ['shell', 'stone', 'kelp', 'scrap'])
      expect(world.nodeSpawns.filter((n) => n.kind === kind).length).toBeGreaterThan(pearls);
  });

  it('has an air pocket roughly every 800 px of depth', () => {
    const depths = generateWorld(5)
      .airPockets.map((a) => a.pos.y)
      .sort((a, b) => a - b);
    expect(depths.length).toBeGreaterThanOrEqual(11);
    for (let i = 1; i < depths.length; i++) expect(depths[i] - depths[i - 1]).toBeLessThan(1000);
  });

  it('is 580 tiles deep with the lair at the bottom and the gate above it', () => {
    const world = generateWorld(2);
    expect(world.height).toBe(580);
    expect(ZONES[ZONES.length - 1]).toMatchObject({ top: 8800, bottom: 9280 });
    expect(WORLD.gateDepth).toBeLessThan(8800);
    expect(world.nodeSpawns.length).toBeGreaterThan(200);
  });
});
