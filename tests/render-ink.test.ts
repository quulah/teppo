import { describe, expect, it } from 'vitest';
import { INK_FX, stepInk, veilAlpha } from '../src/render/ink';
import { PALETTE } from '../src/render/palette';
import { CLOUD_FX, cloudFade, puffCircle, puffLayout } from '../src/render/inkclouds';
import { KNIFE, SQUID_IDLE_FRAMES, SQUID_JET_FRAMES, squidFrames } from '../src/render/sprites';

const DT = 1 / 60;

describe('squid grids', () => {
  it('has jet and idle frames as rectangular palette grids', () => {
    expect(squidFrames()).toHaveLength(SQUID_JET_FRAMES + SQUID_IDLE_FRAMES);
    for (const rows of [...squidFrames(), KNIFE]) {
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

describe('ink cloud puffs', () => {
  it('lays out the same puffs for the same seed and different ones otherwise', () => {
    expect(puffLayout(7)).toEqual(puffLayout(7));
    expect(puffLayout(7)).not.toEqual(puffLayout(8));
  });

  it('has a puff count within bounds', () => {
    for (let seed = 1; seed < 40; seed++) {
      const { length } = puffLayout(seed);
      expect(length).toBeGreaterThanOrEqual(CLOUD_FX.minPuffs);
      expect(length).toBeLessThanOrEqual(CLOUD_FX.maxPuffs);
    }
  });

  it('keeps every puff inside the cloud radius as it ages', () => {
    for (let seed = 1; seed < 40; seed++)
      for (const radius of [4, 12, 20])
        for (const age of [0, 1, 3]) {
          for (const puff of puffLayout(seed)) {
            const c = puffCircle(puff, radius, age);
            expect(Math.hypot(c.x, c.y) + c.r).toBeLessThanOrEqual(radius + 1e-9);
          }
        }
  });

  it('dissolves over the last quarter of life only', () => {
    expect(cloudFade(0, 3)).toBe(1);
    expect(cloudFade(2.25, 3)).toBe(1);
    expect(cloudFade(2.625, 3)).toBeCloseTo(0.5);
    expect(cloudFade(3, 3)).toBe(0);
  });
});

describe('ink veil', () => {
  const dists = Array.from({ length: 80 }, (_, i) => i * 5);

  it('is zero everywhere at strength 0', () => {
    for (const d of dists) expect(veilAlpha(d, 0)).toBe(0);
  });

  it('rises monotonically with distance and stays bounded', () => {
    for (const strength of [0.25, 0.5, 1]) {
      let last = -1;
      for (const d of dists) {
        const a = veilAlpha(d, strength);
        expect(a).toBeGreaterThanOrEqual(last);
        expect(a).toBeGreaterThanOrEqual(0);
        expect(a).toBeLessThanOrEqual(INK_FX.veil.outerAlpha);
        last = a;
      }
    }
  });

  it('is a faint haze close by and near-opaque far off at full strength', () => {
    expect(veilAlpha(0, 1)).toBeCloseTo(INK_FX.veil.innerAlpha);
    expect(veilAlpha(INK_FX.veil.inner.full, 1)).toBeCloseTo(INK_FX.veil.innerAlpha);
    expect(veilAlpha(INK_FX.veil.outer.full, 1)).toBeCloseTo(INK_FX.veil.outerAlpha);
    expect(veilAlpha(400, 1)).toBeCloseTo(INK_FX.veil.outerAlpha);
  });
});
