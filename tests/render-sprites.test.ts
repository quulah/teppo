import { describe, expect, it } from 'vitest';
import { hash } from '../src/render/hash';
import { PALETTE } from '../src/render/palette';
import { PixGrid, sway } from '../src/render/pixgrid';
import {
  BOLT,
  DIVER_SIZE,
  HARPOON,
  JELLYFISH,
  NODES,
  SALVE,
  TEPPO_SIZE,
  WARD,
  anglerGrid,
  diverFrames,
  diverLamp,
  sharkGrid,
  spearGrid,
  teppoGrid,
  turtleFrames,
} from '../src/render/sprites';

const grids: Record<string, string[]> = {
  'diver kick 0': diverFrames()[0],
  'diver kick 1': diverFrames()[1],
  'diver kick 2': diverFrames()[2],
  spear: spearGrid(),
  jellyfish: JELLYFISH,
  harpoon: HARPOON,
  bolt: BOLT,
  salve: SALVE,
  ward: WARD,
  'turtle level': turtleFrames()[1],
  'turtle open': turtleFrames(true)[1],
  shark: sharkGrid(),
  'shark open': sharkGrid(true, true),
  angler: anglerGrid(),
  teppo: teppoGrid(),
  ...Object.fromEntries(Object.entries(NODES).map(([k, v]) => [`node ${k}`, v])),
};

describe('sprite grids', () => {
  for (const [name, rows] of Object.entries(grids))
    it(`${name} is rectangular and uses palette characters`, () => {
      expect(rows.every((row) => row.length === rows[0].length)).toBe(true);
      for (const ch of rows.join('')) expect(ch === '.' || ch in PALETTE).toBe(true);
    });

  it('has the documented sizes', () => {
    expect([grids['diver kick 0'][0].length, grids['diver kick 0'].length]).toEqual([
      DIVER_SIZE.w,
      DIVER_SIZE.h,
    ]);
    expect([grids.shark[0].length, grids.shark.length]).toEqual([24, 12]);
    expect([grids['shark open'][0].length, grids['shark open'].length]).toEqual([24, 12]);
    expect(grids['shark open']).not.toEqual(grids.shark);
    expect([grids.teppo[0].length, grids.teppo.length]).toEqual([TEPPO_SIZE.w, TEPPO_SIZE.h]);
  });

  it('sway keeps the grid size', () => {
    const swayed = sway(JELLYFISH, 'x', 7, 11, 1);
    expect([swayed.length, swayed[0].length]).toEqual([JELLYFISH.length, JELLYFISH[0].length]);
  });
});

describe('PixGrid', () => {
  it('outlines a single cell', () => {
    const g = new PixGrid(3, 3);
    g.set(1, 1, 'w');
    g.outline();
    expect(g.rows()).toEqual(['.k.', 'kwk', '.k.']);
  });
});

describe('diverLamp', () => {
  it('follows the head through pitch and mirroring', () => {
    expect(diverLamp(1, 0)).toEqual({ x: 6, y: -1 });
    expect(diverLamp(-1, 0).x).toBe(-6);
    const down = diverLamp(1, Math.PI / 2);
    expect(down.x).toBeCloseTo(1);
    expect(down.y).toBeCloseTo(6);
    expect(diverLamp(-1, Math.PI / 2).x).toBeCloseTo(-1);
  });
});

describe('hash', () => {
  it('is deterministic and in range', () => {
    expect(hash(3, 4)).toBe(hash(3, 4));
    expect(hash(3, 4)).not.toBe(hash(4, 3));
    for (let i = 0; i < 100; i++) {
      const v = hash(i, i * 7);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});
