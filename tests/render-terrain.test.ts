import { describe, expect, it } from 'vitest';
import { KINDS } from '../src/render/deco-sprites';
import { DECO_PALETTE } from '../src/render/palette';
import { MAX_EDGE, edgeOffset } from '../src/render/terrain-edges';
import { inView, placeDecoration } from '../src/render/terrain-deco';
import { paintRock } from '../src/render/terrain-rock';
import { TILE } from '../src/sim/config';
import type { ZoneName } from '../src/sim/types';
import { generateWorld } from '../src/sim/world';

const ZONE_NAMES: ZoneName[] = ['shallows', 'kelp', 'abyss', 'lair'];
const world = generateWorld(1);

describe('edge offsets', () => {
  it('are deterministic and within three pixels', () => {
    for (let line = 0; line < 600; line += 16)
      for (let along = 0; along < 400; along++) {
        const e = edgeOffset(line % 32 === 0, line, along);
        expect(e).toBe(edgeOffset(line % 32 === 0, line, along));
        expect(Math.abs(e)).toBeLessThanOrEqual(MAX_EDGE);
      }
  });

  it('vary smoothly along a face and between positions', () => {
    const values = new Set<number>();
    for (let along = 0; along < 400; along++) {
      const e = edgeOffset(true, 160, along);
      values.add(e);
      expect(Math.abs(e - edgeOffset(true, 160, along + 1))).toBeLessThanOrEqual(2);
    }
    expect(values.size).toBeGreaterThanOrEqual(4);
  });
});

describe('rock painting', () => {
  const rows = 40;
  const paint = () => {
    const out = new Uint32Array(world.width * TILE * rows * TILE);
    paintRock(world, out, 0, rows);
    return out;
  };

  it('is deterministic', () => {
    expect(paint()).toEqual(paint());
  });

  it('stays within three pixels of the tile grid', () => {
    const out = paint();
    const stride = world.width * TILE;
    const solid = (tx: number, ty: number) => world.tiles[ty * world.width + tx] === 1;
    for (let ty = 1; ty < rows - 1; ty++)
      for (let tx = 1; tx < world.width - 1; tx++) {
        if (solid(tx, ty)) continue;
        for (let py = 0; py < TILE; py++)
          for (let px = 0; px < TILE; px++) {
            if (out[(ty * TILE + py) * stride + tx * TILE + px] === 0) continue;
            const reach = Math.min(
              solid(tx, ty - 1) ? py : 99,
              solid(tx, ty + 1) ? TILE - 1 - py : 99,
              solid(tx - 1, ty) ? px : 99,
              solid(tx + 1, ty) ? TILE - 1 - px : 99,
            );
            expect(reach).toBeLessThanOrEqual(MAX_EDGE);
          }
      }
  });

  it('leaves no holes in the rock interior', () => {
    const out = paint();
    const stride = world.width * TILE;
    const solid = (tx: number, ty: number) => world.tiles[ty * world.width + tx] === 1;
    for (let ty = 1; ty < rows - 1; ty++)
      for (let tx = 1; tx < world.width - 1; tx++) {
        const buried = [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => solid(tx + dx, ty + dy)));
        if (buried) expect(out[(ty * TILE + 8) * stride + tx * TILE + 8]).not.toBe(0);
      }
  });
});

describe('decoration', () => {
  const deco = placeDecoration(world);
  const all = [...deco.baked, ...deco.swaying];

  it('is deterministic', () => {
    const again = placeDecoration(world);
    const key = (d: typeof deco) =>
      [...d.baked, ...d.swaying].map((p) => `${p.kind.id}/${p.variant}/${p.flip}/${p.x}/${p.y}`);
    expect(key(again)).toEqual(key(deco));
  });

  it('never overlaps itself', () => {
    const sorted = [...all].sort((a, b) => a.y - b.y);
    for (let i = 0; i < sorted.length; i++)
      for (let j = i + 1; j < sorted.length && sorted[j].y < sorted[i].y + 16; j++) {
        const a = sorted[i];
        const b = sorted[j];
        const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
        expect(apart).toBe(true);
      }
  });

  it('keeps air pockets, resource nodes and the lair objectives clear', () => {
    const clear = (x: number, y: number, r: number) =>
      all.every((p) => p.x + p.w < x - r || p.x > x + r || p.y + p.h < y - r || p.y > y + r);
    for (const pocket of world.airPockets) expect(clear(pocket.pos.x, pocket.pos.y, 8)).toBe(true);
    for (const spawn of world.nodeSpawns) expect(clear(spawn.pos.x, spawn.pos.y, 4)).toBe(true);
    for (const spot of [world.lair.pearl, world.lair.cage])
      expect(clear(spot.x, spot.y, 2 * TILE)).toBe(true);
  });

  it('stays within a tile row of the rock it grows on', () => {
    for (const p of all) {
      expect(p.w).toBeLessThanOrEqual(15);
      expect(p.h).toBeLessThanOrEqual(14);
    }
  });

  it('has at least four kinds per zone, with a modest swaying share and glow only where dark', () => {
    for (const zone of ZONE_NAMES) {
      const placed = new Set(all.filter((p) => p.zone === zone).map((p) => p.kind.id));
      expect(placed.size).toBeGreaterThanOrEqual(4);
      expect(KINDS.filter((k) => k.zones.includes(zone)).length).toBeGreaterThanOrEqual(4);
    }
    expect(deco.swaying.length / all.length).toBeGreaterThan(0.03);
    expect(deco.swaying.length / all.length).toBeLessThan(0.5);
    for (const p of deco.glowing) expect(['abyss', 'lair']).toContain(p.zone);
  });

  it('uses only known palette characters', () => {
    for (const k of KINDS)
      for (const rows of k.variants)
        for (const ch of rows.join(''))
          expect(ch === '.' || (k.rock && '123'.includes(ch)) || ch in DECO_PALETTE).toBe(true);
  });

  it('finds the pieces on screen without scanning the world', () => {
    const seen = inView(deco.glowing, 0, 6000, 320, 180, 1000);
    const expected = deco.glowing.filter(
      (p) => p.y + p.h > 6000 && p.y < 6180 && p.x + p.w > 0 && p.x < 320,
    );
    expect(seen).toEqual(expected);
  });
});
