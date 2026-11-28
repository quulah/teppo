import { describe, expect, it } from 'vitest';
import { weaponLabel } from '../src/render/hud';
import { aimAlpha, frayFraction, ropePoints, ropeShape, ropeTension } from '../src/render/rope';
import { TEPPO } from '../src/sim/config';

const A = { x: 10, y: 20 };
const B = { x: 130, y: 70 };

describe('rope points', () => {
  it('are deterministic and end exactly on both anchors', () => {
    const shape = ropeShape(0.3);
    const first = ropePoints(A, B, shape, 1.7);
    expect(ropePoints(A, B, shape, 1.7)).toEqual(first);
    expect(first[0]).toEqual(A);
    expect(first[first.length - 1]).toEqual(B);
    expect(first.length).toBeGreaterThan(40);
  });

  it('handles a zero-length rope', () => {
    expect(ropePoints(A, A, ropeShape(0), 0)).toEqual([A, A]);
  });

  it('sag droops the middle and tension removes it', () => {
    const level = { x: 100, y: 0 };
    const slack = ropePoints({ x: 0, y: 0 }, level, { sag: 6, wobble: 0, speed: 0 }, 0);
    expect(slack[Math.floor(slack.length / 2)].y).toBeCloseTo(6, 0);
    expect(ropeShape(1).sag).toBe(0);
    expect(ropeShape(1).wobble).toBeLessThan(ropeShape(0).wobble);
  });
});

describe('rope tension', () => {
  it('is slack early in the tow, tightens before the reel and is full while reeling', () => {
    expect(ropeTension('tow', 4)).toBe(0);
    expect(ropeTension('tow', 0.1)).toBeGreaterThan(0.3);
    expect(ropeTension('tow', 0)).toBeLessThan(1);
    expect(ropeTension('reel', 0)).toBe(1);
  });
});

describe('fray fraction', () => {
  it('maps hacks to 0..1 and clamps', () => {
    expect(frayFraction(0, TEPPO.rope.hacks)).toBe(0);
    expect(frayFraction(TEPPO.rope.hacks / 2, TEPPO.rope.hacks)).toBe(0.5);
    expect(frayFraction(TEPPO.rope.hacks, TEPPO.rope.hacks)).toBe(1);
    expect(frayFraction(99, TEPPO.rope.hacks)).toBe(1);
  });
});

describe('aim line alpha', () => {
  it('builds through the windup and stays within 0..1', () => {
    const windup = TEPPO.spear.windup;
    const mean = (left: number) => {
      let sum = 0;
      for (let t = 0; t < 2; t += 0.01) sum += aimAlpha(left, windup, t);
      return sum / 200;
    };
    expect(mean(windup * 0.1)).toBeGreaterThan(mean(windup * 0.9));
    for (let t = 0; t < 1; t += 0.013)
      for (const left of [0, windup / 2, windup]) {
        const a = aimAlpha(left, windup, t);
        expect(a).toBeGreaterThanOrEqual(0);
        expect(a).toBeLessThanOrEqual(1);
      }
  });

  it('flickers faster near the throw', () => {
    const windup = 0.7;
    const swings = (left: number) => {
      let count = 0;
      let prev = aimAlpha(left, windup, 0);
      let rising = true;
      for (let t = 0.001; t < 1; t += 0.001) {
        const a = aimAlpha(left, windup, t);
        if (rising !== a > prev) count++;
        rising = a > prev;
        prev = a;
      }
      return count;
    };
    expect(swings(0.05)).toBeGreaterThan(swings(0.65));
  });
});

describe('weapon label', () => {
  it('shows the knife without the gun', () => {
    expect(weaponLabel(false, 0, false)).toMatchObject({ text: 'KNIFE', knife: true });
  });

  it('shows the bolt count with the gun', () => {
    expect(weaponLabel(true, 12, false)).toMatchObject({
      text: 'HARPOON X12',
      knife: false,
      empty: false,
    });
  });

  it('flags an empty gun and falls back to the knife icon', () => {
    expect(weaponLabel(true, 0, false)).toMatchObject({
      text: 'HARPOON EMPTY',
      knife: true,
      empty: true,
    });
  });

  it('shows the knife while roped', () => {
    expect(weaponLabel(true, 12, true)).toMatchObject({ text: 'KNIFE', knife: true });
  });
});
