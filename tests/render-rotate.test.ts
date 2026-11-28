import { describe, expect, it } from 'vitest';
import {
  clamp,
  easeAngle,
  pickStep,
  rotateGrid,
  rotatedSize,
  rotatedVariants,
} from '../src/render/rotate';

const SRC = ['ab....', 'cdef..', '.gh...', '....ij'];

function cells(rows: string[]): Map<string, [number, number]> {
  const found = new Map<string, [number, number]>();
  rows.forEach((row, y) => [...row].forEach((c, x) => c !== '.' && found.set(c, [x, y])));
  return found;
}

describe('rotateGrid', () => {
  it('pads to a square canvas of the same parity', () => {
    const out = rotateGrid(SRC, 0);
    expect(out).toHaveLength(rotatedSize(6, 4));
    expect(out.every((r) => r.length === out.length)).toBe(true);
    expect(out.length % 2).toBe(0);
    expect(rotatedSize(13, 5) % 2).toBe(1);
  });

  it('keeps every cell at 0 degrees', () => {
    const out = rotateGrid(SRC, 0);
    const offset = (out.length - 6) / 2;
    const origin = cells(SRC);
    const moved = cells(out);
    for (const [c, [x, y]] of origin)
      expect(moved.get(c)).toEqual([x + offset, y + (out.length - 4) / 2]);
  });

  it('maps cells exactly at 90 degrees clockwise', () => {
    const out = rotateGrid(SRC, Math.PI / 2);
    const size = out.length;
    const origin = cells(SRC);
    const moved = cells(out);
    expect(moved.size).toBe(origin.size);
    for (const [c, [x, y]] of origin) {
      const dx = x + 0.5 - 3;
      const dy = y + 0.5 - 2;
      expect(moved.get(c)).toEqual([Math.floor(-dy + size / 2), Math.floor(dx + size / 2)]);
    }
  });

  it('only emits source characters, at any angle', () => {
    for (const angle of [0.3, 1, 2.2, 4, 5.9]) {
      const used = new Set(rotateGrid(SRC, angle).join(''));
      used.delete('.');
      for (const c of used) expect('abcdefghij').toContain(c);
    }
  });
});

describe('rotatedVariants', () => {
  it('outlines each variant with the same square size', () => {
    const variants = rotatedVariants(['ww', 'ww'], 4);
    expect(variants).toHaveLength(4);
    for (const v of variants) {
      expect(v.every((r) => r.length === v.length)).toBe(true);
      expect(v.join('')).toContain('k');
      expect(v.join('').split('w').length - 1).toBe(4);
    }
  });
});

describe('pickStep', () => {
  it('picks the nearest step and wraps', () => {
    expect(pickStep(0, 16)).toBe(0);
    expect(pickStep(Math.PI / 2, 16)).toBe(4);
    expect(pickStep(-Math.PI / 2, 16)).toBe(12);
    expect(pickStep(2 * Math.PI - 0.01, 16)).toBe(0);
    expect(pickStep(0.2, 16)).toBe(1);
    expect(pickStep(0.19, 16)).toBe(0);
  });
});

describe('easeAngle', () => {
  it('takes the short way round', () => {
    const next = easeAngle(3, -3, 5, 0.1);
    expect(next).toBeGreaterThan(3);
  });

  it('converges and never overshoots', () => {
    let a = 0;
    for (let i = 0; i < 200; i++) a = easeAngle(a, 1, 8, 1 / 60);
    expect(a).toBeCloseTo(1, 3);
    expect(easeAngle(0, 1, 8, 0)).toBe(0);
  });
});

describe('clamp', () => {
  it('limits to the range', () => {
    expect(clamp(5, -1, 1)).toBe(1);
    expect(clamp(-5, -1, 1)).toBe(-1);
    expect(clamp(0.5, -1, 1)).toBe(0.5);
  });
});
