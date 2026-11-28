import type { GameState, Vec } from '../sim/types';
import { lairFloor } from './entities';
import type { Font } from './font';
import { UI } from './palette';
import { CAGE_SIZE } from './sprites';
import { panel } from './ui';
import { WIDTH, type View } from './view';

export const HINT_RANGE = 70;
const HINT_Y = 28;
const RING_RADIUS = 6;

export interface LairHint {
  /** Text and colour per line. */
  lines: [string, string][];
}

const near = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y) <= HINT_RANGE;

/** Hints appear only once Teppo has retreated and the diver is close to an objective. */
export function lairHints(state: GameState): LairHint[] {
  if (state.teppo.state !== 'gone') return [];
  const { pearl, cage } = state.lair;
  const hints: LairHint[] = [];
  if (!pearl.taken && near(pearl.pos, state.player.pos))
    hints.push({
      lines: [
        ['TOUCH THE PEARL', UI.text],
        ['UNTOLD RICHES', UI.highlight],
        ["BRLRLRGGH'H STAYS CAGED", UI.dim],
      ],
    });
  if (near(cage.pos, state.player.pos))
    hints.push({
      lines: [
        ["HOLD F TO FREE BRLRLRGGH'H", UI.text],
        ['ETERNAL FRIENDSHIP', UI.highlight],
        ['THE PEARL IS LOST', UI.dim],
      ],
    });
  return hints;
}

export function drawLairHints(ctx: CanvasRenderingContext2D, font: Font, state: GameState): void {
  let y = HINT_Y;
  for (const hint of lairHints(state)) {
    const width = Math.max(...hint.lines.map(([text]) => text.length)) * 4 + 7;
    const height = hint.lines.length * 7 + 5;
    const x = Math.round((WIDTH - width) / 2);
    panel(ctx, x, y, width, height);
    hint.lines.forEach(([text, colour], i) => font.draw(ctx, text, x + 4, y + 3 + i * 7, colour));
    y += height + 2;
  }
}

/** Pixel ring filling clockwise from the top while interact is held at the cage. */
export function drawCageProgress(
  ctx: CanvasRenderingContext2D,
  view: View,
  state: GameState,
): void {
  const { cage } = state.lair;
  if (cage.progress <= 0 || state.teppo.state !== 'gone') return;
  const cx = Math.round(cage.pos.x - view.camX);
  const cy = Math.round(lairFloor(cage.pos) - CAGE_SIZE.h - view.camY - RING_RADIUS - 3);
  const steps = 48;
  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    ctx.fillStyle = i / steps < cage.progress ? UI.good : '#2b4660';
    ctx.fillRect(
      Math.round(cx + Math.sin(angle) * RING_RADIUS),
      Math.round(cy - Math.cos(angle) * RING_RADIUS),
      2,
      2,
    );
  }
}
