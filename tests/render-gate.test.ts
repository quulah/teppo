import { describe, expect, it } from 'vitest';
import { WORLD } from '../src/sim/config';
import type { GameState } from '../src/sim/types';
import { drawGateDark, drawGateHint, hintVisible } from '../src/render/gate';
import { HEIGHT } from '../src/render/view';

const at = (y: number, lamp: boolean) =>
  ({ player: { pos: { x: 0, y }, upgrades: { lamp } } }) as unknown as GameState;

function stubContext(): { ctx: CanvasRenderingContext2D; calls: string[] } {
  const calls: string[] = [];
  const ctx = new Proxy(
    {},
    {
      get: (_, name) =>
        name === 'createLinearGradient'
          ? () => ({ addColorStop() {} })
          : (...args: unknown[]) => {
              calls.push(`${String(name)}:${args.join(',')}`);
            },
      set: () => true,
    },
  ) as CanvasRenderingContext2D;
  return { ctx, calls };
}

describe('deep gate', () => {
  it('hints only without the lamp and within 40 px of the gate', () => {
    expect(hintVisible(at(WORLD.gateDepth - 41, false))).toBe(false);
    expect(hintVisible(at(WORLD.gateDepth - 39, false))).toBe(true);
    expect(hintVisible(at(WORLD.gateDepth, true))).toBe(false);
  });

  it('draws black below the gate only without the lamp', () => {
    const view = {
      camX: 0,
      camY: WORLD.gateDepth - HEIGHT / 2,
      time: 0,
      retreat: 0,
      diverPitch: 0,
      teppoPitch: 0,
    };
    const dark = stubContext();
    drawGateDark(dark.ctx, view, at(WORLD.gateDepth, false));
    expect(dark.calls).toContain(`fillRect:0,${HEIGHT / 2},320,${HEIGHT / 2}`);
    const lit = stubContext();
    drawGateDark(lit.ctx, view, at(WORLD.gateDepth, true));
    expect(lit.calls).toEqual([]);
  });

  it('hint draws two lines of text', () => {
    const lines: string[] = [];
    const font = { drawCentred: (_c: unknown, text: string) => lines.push(text) };
    drawGateHint(stubContext().ctx, font as never, at(WORLD.gateDepth, false));
    expect(lines).toEqual(['TOO DARK TO GO DEEPER', 'CRAFT A DIVE LAMP (E)']);
  });
});
