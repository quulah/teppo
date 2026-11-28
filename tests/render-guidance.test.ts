import { describe, expect, it } from 'vitest';
import { NOTICE_SECONDS, createCraftNotice, reminderAlpha } from '../src/render/guidance';
import type { GameState } from '../src/sim/types';

describe('start reminder', () => {
  it('holds, then fades out by 8 seconds', () => {
    expect(reminderAlpha(0)).toBe(1);
    expect(reminderAlpha(6)).toBe(1);
    expect(reminderAlpha(7)).toBeCloseTo(0.5);
    expect(reminderAlpha(8)).toBe(0);
    expect(reminderAlpha(30)).toBe(0);
  });
});

describe('craft notice', () => {
  const noop = new Proxy({}, { get: () => () => {}, set: () => true }) as CanvasRenderingContext2D;
  const crafted = (): GameState =>
    ({ events: [{ type: 'craft', recipe: 'harpoon' }] }) as unknown as GameState;

  it('counts down only while visible and resets on a new game', () => {
    const notice = createCraftNotice();
    const state = crafted();
    const drawn: string[] = [];
    const font = {
      draw() {},
      drawRight() {},
      drawCentred: (_ctx: unknown, text: string) => void drawn.push(text),
    };
    notice.update(state, 0, false);
    state.events = [];
    notice.update(state, NOTICE_SECONDS * 2, false);
    notice.draw(noop, font);
    expect(drawn).toHaveLength(1);
    expect(drawn[0]).toContain('HARPOON');

    notice.update(state, NOTICE_SECONDS + 0.1, true);
    notice.draw(noop, font);
    expect(drawn).toHaveLength(1);

    notice.update(crafted(), 0, true);
    notice.update({ events: [] } as unknown as GameState, 0, true);
    notice.draw(noop, font);
    expect(drawn).toHaveLength(1);
  });
});
