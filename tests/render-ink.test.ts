import { describe, expect, it } from 'vitest';
import { INK_FX, stepInk } from '../src/render/ink';
import { PALETTE } from '../src/render/palette';
import {
  INK,
  KNIFE,
  SQUID_IDLE_FRAMES,
  SQUID_JET_FRAMES,
  squidFrames,
} from '../src/render/sprites';

const DT = 1 / 60;

describe('squid grids', () => {
  it('has jet and idle frames as rectangular palette grids', () => {
    expect(squidFrames()).toHaveLength(SQUID_JET_FRAMES + SQUID_IDLE_FRAMES);
    for (const rows of [...squidFrames(), INK, KNIFE]) {
      expect(rows.every((row) => row.length === rows[0].length)).toBe(true);
      for (const ch of rows.join('')) expect(ch === '.' || ch in PALETTE).toBe(true);
    }
  });
});

describe('ink strength', () => {
  it('ramps up over the ramp time and holds', () => {
    let level = 0;
    let t = 0;
    while (level < 1) {
      level = stepInk(level, 4.5, DT);
      t += DT;
      expect(t).toBeLessThan(INK_FX.ramp + 2 * DT);
    }
    expect(stepInk(1, 3, DT)).toBe(1);
  });

  it('eases out over the last second and reaches zero', () => {
    expect(stepInk(1, 0.5, DT)).toBeCloseTo(0.5);
    expect(stepInk(0.5, 0, DT)).toBe(0);
  });

  it('does not jump when ink is refreshed mid ease-out', () => {
    const level = stepInk(0.4, 4.5, DT);
    expect(level - 0.4).toBeLessThanOrEqual(DT / INK_FX.ramp + 1e-9);
  });
});
