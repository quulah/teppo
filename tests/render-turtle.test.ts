import { describe, expect, it } from 'vitest';
import { PALETTE } from '../src/render/palette';
import {
  TURTLE_ALERT_SWAP,
  TURTLE_LEVEL_FRAME,
  TURTLE_SIZE,
  TURTLE_STROKE_FRAMES,
  turtleFrames,
} from '../src/render/sprites';

const closed = turtleFrames(false);
const open = turtleFrames(true);

const opaque = (rows: string[], x: number, y: number) => rows[y][x] !== '.';

describe('turtle sprites', () => {
  it('has a closed and an open set of stroke frames of the documented size', () => {
    expect(closed).toHaveLength(TURTLE_STROKE_FRAMES);
    expect(open).toHaveLength(TURTLE_STROKE_FRAMES);
    for (const rows of [...closed, ...open])
      expect([rows[0].length, rows.length]).toEqual([TURTLE_SIZE.w, TURTLE_SIZE.h]);
  });

  it('draws something in every frame', () => {
    for (const rows of [...closed, ...open]) expect(rows.join('')).toMatch(/[^.]/);
  });

  it('puts the head on the facing side, below the top of the dome', () => {
    for (const rows of [...closed, ...open]) {
      let right = 0;
      for (let x = 0; x < rows[0].length; x++)
        if (rows.some((_, y) => opaque(rows, x, y))) right = x;
      const headRows = rows.map((_, y) => y).filter((y) => opaque(rows, right, y));
      const domeTop = rows.findIndex((row) => /[^.]/.test(row));
      expect(Math.min(...headRows)).toBeGreaterThan(domeTop);
      expect(Math.max(...headRows)).toBeLessThanOrEqual(10);
    }
  });

  it('strokes with the front flipper: every stroke frame differs', () => {
    expect(new Set(closed.map((r) => r.join('\n'))).size).toBe(TURTLE_STROKE_FRAMES);
  });

  it('the open beak differs from the closed one only around the beak', () => {
    for (let f = 0; f < TURTLE_STROKE_FRAMES; f++) {
      const diff: [number, number][] = [];
      closed[f].forEach((row, y) =>
        [...row].forEach((ch, x) => {
          if (ch !== open[f][y][x]) diff.push([x, y]);
        }),
      );
      expect(diff.length).toBeGreaterThan(0);
      for (const [x, y] of diff) {
        expect(x).toBeGreaterThanOrEqual(19);
        expect(y).toBeGreaterThanOrEqual(7);
        expect(y).toBeLessThanOrEqual(10);
      }
    }
  });

  it('has a level frame to hold while idle', () => {
    expect(TURTLE_LEVEL_FRAME).toBeGreaterThanOrEqual(0);
    expect(TURTLE_LEVEL_FRAME).toBeLessThan(TURTLE_STROKE_FRAMES);
  });

  it('alert swap maps to palette characters', () => {
    for (const to of Object.values(TURTLE_ALERT_SWAP)) expect(to in PALETTE).toBe(true);
  });
});
