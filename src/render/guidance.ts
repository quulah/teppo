import { RECIPES } from '../sim/crafting';
import type { GameState } from '../sim/types';
import { textWidth, type Font } from './font';
import { UI } from './palette';
import { HEIGHT, WIDTH } from './view';

export const REMINDER_TEXT = 'WASD SWIM   SPACE ATTACK   E CRAFT   Q SALVE';
const REMINDER_HOLD = 6;
const REMINDER_FADE = 2;
const REMINDER_Y = HEIGHT - 24;
export const NOTICE_SECONDS = 3.5;
const NOTICE_Y = 58;

/** Opacity of the start-of-run control reminder: full for 6 s of run time, then fading out over 2 s. */
export function reminderAlpha(time: number): number {
  return Math.max(0, Math.min(1, (REMINDER_HOLD + REMINDER_FADE - time) / REMINDER_FADE));
}

function banner(
  ctx: CanvasRenderingContext2D,
  font: Font,
  text: string,
  y: number,
  colour: string,
  alpha: number,
): void {
  const width = textWidth(text) + 8;
  const x = Math.round((WIDTH - width) / 2);
  ctx.globalAlpha = alpha * 0.85;
  ctx.fillStyle = UI.panel;
  ctx.fillRect(x, y, width, 11);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = UI.panelEdge;
  ctx.fillRect(x, y, width, 1);
  ctx.fillRect(x, y + 10, width, 1);
  ctx.fillRect(x, y, 1, 11);
  ctx.fillRect(x + width - 1, y, 1, 11);
  font.drawCentred(ctx, text, WIDTH / 2, y + 3, colour);
  ctx.globalAlpha = 1;
}

export function drawReminder(ctx: CanvasRenderingContext2D, font: Font, state: GameState): void {
  const alpha = reminderAlpha(state.time);
  if (alpha > 0) banner(ctx, font, REMINDER_TEXT, REMINDER_Y, UI.text, alpha);
}

export interface CraftNotice {
  /** Records craft events; the notice only counts down while `visible`, so one made in the menu is still there on return. */
  update(state: GameState, dt: number, visible: boolean): void;
  draw(ctx: CanvasRenderingContext2D, font: Font): void;
}

export function createCraftNotice(): CraftNotice {
  let seen: GameState | null = null;
  let text = '';
  let left = 0;
  return {
    update(state, dt, visible) {
      if (state !== seen) left = 0;
      seen = state;
      for (const event of state.events)
        if (event.type === 'craft') {
          text = RECIPES.find((recipe) => recipe.id === event.recipe)!.usage;
          left = NOTICE_SECONDS;
        }
      if (visible) left = Math.max(0, left - dt);
    },
    draw(ctx, font) {
      if (left > 0) banner(ctx, font, text, NOTICE_Y, UI.highlight, Math.min(1, left / 0.8));
    },
  };
}
