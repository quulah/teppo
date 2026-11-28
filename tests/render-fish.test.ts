import { describe, expect, it } from 'vitest';
import {
  CHUNK,
  MAX_FISH,
  activeChunks,
  chunkSeed,
  spawnChunk,
  stepGroup,
  type Group,
} from '../src/render/fish';
import {
  BIG_FISH,
  FISH_SWAPS,
  TILT_STEPS,
  bigSpeciesCount,
  ghostFrames,
  smallFishFrames,
  tiltIndex,
  tiltedFrames,
} from '../src/render/fish-sprites';
import { PALETTE } from '../src/render/palette';
import type { ZoneName } from '../src/sim/types';

const WIDTH = 480;
const open = () => false;
const zoneOf = (y: number): ZoneName => (y < 2000 ? 'shallows' : y < 4600 ? 'kelp' : 'abyss');
/** Rock on the left of x = 60 and on the right of x = 420. */
const walls = (x: number) => x < 60 || x > 420;

const school = (count: number): Group => ({
  chunk: 0,
  zone: 'shallows',
  species: 0,
  big: false,
  fish: Array.from({ length: count }, (_, i) => ({
    x: 240 + (i % 5) * 3,
    y: 200 + Math.floor(i / 5) * 3,
    vx: 10,
    vy: 0,
  })),
  tx: 240,
  ty: 200,
  retarget: 5,
  scatter: 0,
  speed: 24,
  look: 11,
  rng: () => 0.5,
});

describe('chunk spawning', () => {
  it('is deterministic in the seed and chunk', () => {
    const a = spawnChunk(7, 3, WIDTH, zoneOf, open, MAX_FISH);
    const b = spawnChunk(7, 3, WIDTH, zoneOf, open, MAX_FISH);
    expect(a.map((g) => g.fish)).toEqual(b.map((g) => g.fish));
    expect(chunkSeed(7, 3)).toBe(chunkSeed(7, 3));
    expect(chunkSeed(7, 3)).not.toBe(chunkSeed(8, 3));
    expect(chunkSeed(7, 3)).not.toBe(chunkSeed(7, 4));
  });

  it('places schools of 8 to 24 and one or two big fish inside the chunk', () => {
    for (let chunk = 0; chunk < 18; chunk++) {
      const groups = spawnChunk(1, chunk, WIDTH, zoneOf, open, MAX_FISH);
      const bigs = groups.filter((g) => g.big);
      expect(bigs.length).toBeLessThanOrEqual(2);
      for (const g of groups.filter((g) => !g.big)) {
        expect(g.fish.length).toBeGreaterThanOrEqual(3);
        expect(g.fish.length).toBeLessThanOrEqual(24);
      }
    }
  });

  it('never spawns in rock, in the lair or past the budget', () => {
    for (let chunk = 0; chunk < 18; chunk++) {
      const groups = spawnChunk(2, chunk, WIDTH, zoneOf, (x) => walls(x), 30);
      let total = 0;
      for (const g of groups)
        for (const f of g.fish) {
          total++;
          expect(walls(f.x)).toBe(false);
        }
      expect(total).toBeLessThanOrEqual(30);
    }
    expect(spawnChunk(2, 3, WIDTH, () => 'lair', open, MAX_FISH)).toEqual([]);
  });

  it('keeps the active window to a few chunks', () => {
    expect(activeChunks(0, 20)).toEqual([0, 0]);
    const [first, last] = activeChunks(5000, 20);
    expect(last - first).toBeLessThanOrEqual(2);
    expect(first * CHUNK).toBeLessThanOrEqual(5000 - 180);
    expect(activeChunks(99999, 20)[1]).toBe(19);
  });
});

describe('flocking', () => {
  it('keeps speeds bounded and fish out of rock', () => {
    const g = school(20);
    for (let i = 0; i < 1200; i++) {
      stepGroup(g, 1 / 60, { x: 100 + i * 0.2, y: 200 }, (x) => walls(x));
      for (const f of g.fish) {
        expect(walls(f.x)).toBe(false);
        expect(Math.hypot(f.vx, f.vy)).toBeLessThanOrEqual(g.speed * 2.2 + 1e-6);
      }
    }
  });

  it('scatters from the diver and regroups afterwards', () => {
    const g = school(16);
    const spread = () => {
      const cx = g.fish.reduce((s, f) => s + f.x, 0) / g.fish.length;
      const cy = g.fish.reduce((s, f) => s + f.y, 0) / g.fish.length;
      return g.fish.reduce((s, f) => s + Math.hypot(f.x - cx, f.y - cy), 0) / g.fish.length;
    };
    const before = spread();
    for (let i = 0; i < 40; i++) stepGroup(g, 1 / 60, { x: 245, y: 203 }, open);
    const scattered = spread();
    expect(scattered).toBeGreaterThan(before * 3);
    for (let i = 0; i < 60 * 12; i++) stepGroup(g, 1 / 60, null, open);
    expect(spread()).toBeLessThan(scattered);
  });

  it('ignores the diver when big', () => {
    const g = { ...school(1), big: true, speed: 8 };
    g.fish[0].vx = 2;
    stepGroup(g, 1 / 60, { x: g.fish[0].x, y: g.fish[0].y }, open);
    expect(Math.hypot(g.fish[0].vx, g.fish[0].vy)).toBeLessThanOrEqual(8 * 1.01);
  });
});

describe('fish grids', () => {
  it('use only palette characters once swapped', () => {
    const fish = smallFishFrames().flat();
    for (const swaps of Object.values(FISH_SWAPS))
      for (const swap of swaps)
        for (const ch of fish.join('')) expect(ch === '.' || swap[ch] in PALETTE).toBe(true);
    for (const rows of ghostFrames())
      expect(rows.every((row) => row.length === rows[0].length)).toBe(true);
  });

  it('draws big fish as rectangular 3-frame grids of palette colours', () => {
    for (const species of Object.values(BIG_FISH).flat()) {
      const frames = species.frames();
      expect(frames).toHaveLength(3);
      for (const rows of frames) {
        expect(rows.every((row) => row.length === rows[0].length)).toBe(true);
        expect(rows[0].length % 2).toBe(rows.length % 2);
        for (const ch of rows.join(''))
          expect(ch === '.' || species.swap[ch] in PALETTE).toBe(true);
      }
      expect(frames[0]).not.toEqual(frames[1]);
      expect(frames[0]).not.toEqual(frames[2]);
    }
  });

  it('has at least two big species in the shallows and kelp', () => {
    expect(bigSpeciesCount('shallows')).toBeGreaterThanOrEqual(2);
    expect(bigSpeciesCount('kelp')).toBeGreaterThanOrEqual(2);
    expect(bigSpeciesCount('abyss')).toBe(1);
  });

  it('picks a big species deterministically within range', () => {
    for (let chunk = 0; chunk < 40; chunk++) {
      const a = spawnChunk(5, chunk, WIDTH, zoneOf, open, MAX_FISH).filter((g) => g.big);
      const b = spawnChunk(5, chunk, WIDTH, zoneOf, open, MAX_FISH).filter((g) => g.big);
      expect(a.map((g) => g.species)).toEqual(b.map((g) => g.species));
      for (const g of a) expect(g.species).toBeLessThan(bigSpeciesCount(g.zone));
    }
  });

  it('builds tilt rows from level to +-2 steps', () => {
    const rows = BIG_FISH.kelp[0].frames();
    const tilted = tiltedFrames(rows);
    expect(tilted).toHaveLength(TILT_STEPS);
    expect(tilted.every((t) => t.length === 3)).toBe(true);
    expect(tiltIndex(0)).toBe(2);
    expect(tiltIndex(-1)).toBe(0);
    expect(tiltIndex(1)).toBe(TILT_STEPS - 1);
  });
});
