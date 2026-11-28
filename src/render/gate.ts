import { WORLD } from '../sim/config';
import type { GameState } from '../sim/types';
import type { Font } from './font';
import { UI } from './palette';
import { panel } from './ui';
import { HEIGHT, WIDTH, type View } from './view';

const FADE = 120;
const HINT_RANGE = 40;

export function lampBlocked(state: GameState): boolean {
  return !state.player.upgrades.lamp;
}

export function hintVisible(state: GameState): boolean {
  return lampBlocked(state) && state.player.pos.y >= WORLD.gateDepth - HINT_RANGE;
}

/** Without the lamp the water beyond the gate is black, thickening over the last FADE pixels. */
export function drawGateDark(ctx: CanvasRenderingContext2D, view: View, state: GameState): void {
  if (!lampBlocked(state)) return;
  const bottom = Math.round(WORLD.gateDepth - view.camY);
  const top = bottom - FADE;
  if (top >= HEIGHT) return;
  const gradient = ctx.createLinearGradient(0, top, 0, bottom);
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 1)');
  ctx.fillStyle = gradient;
  const from = Math.max(0, top);
  ctx.fillRect(0, from, WIDTH, Math.max(0, Math.min(HEIGHT, bottom) - from));
  if (bottom < HEIGHT) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, Math.max(0, bottom), WIDTH, HEIGHT - Math.max(0, bottom));
  }
}

export function drawGateHint(ctx: CanvasRenderingContext2D, font: Font, state: GameState): void {
  if (!hintVisible(state)) return;
  panel(ctx, 70, 56, 180, 24);
  font.drawCentred(ctx, 'TOO DARK TO GO DEEPER', WIDTH / 2, 60, UI.warn);
  font.drawCentred(ctx, 'CRAFT A DIVE LAMP (E)', WIDTH / 2, 70, UI.highlight);
}
