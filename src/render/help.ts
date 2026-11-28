import type { Font } from './font';
import { UI } from './palette';
import { panel } from './ui';
import { HEIGHT, WIDTH } from './view';

export const HELP_KEYS: [key: string, action: string][] = [
  ['WASD/ARROWS', 'SWIM'],
  ['SPACE', 'ATTACK'],
  ['E', 'CRAFT'],
  ['Q', 'USE SALVE'],
  ['F', 'INTERACT (HOLD)'],
  ['P/ESC', 'PAUSE'],
  ['M', 'MUTE'],
  ['H', 'HELP'],
];

export const ATTACK_NOTE = 'FIRES YOUR HARPOON WHEN YOU HAVE ONE, AIM BY SWIMMING';

export const HELP_TIPS = [
  'AIR POCKETS REFILL YOUR OXYGEN',
  'COLLECT MATERIALS AND CRAFT UPGRADES WITH E',
  'THE WATER GROWS DARKER AS YOU DIVE',
  'SALVES HEAL YOU. CRAFT A FEW BEFORE GOING DEEP',
  'CRAFT BOLTS FOR THE HARPOON GUN',
];

const HINT = 'H HELP';

/** Small boxed hint in the bottom-right corner of the HUD. */
export function drawHelpHint(ctx: CanvasRenderingContext2D, font: Font): void {
  panel(ctx, WIDTH - 31, HEIGHT - 13, 29, 11);
  font.drawRight(ctx, HINT, WIDTH - 5, HEIGHT - 10, UI.dim);
}

export function drawHelpPanel(ctx: CanvasRenderingContext2D, font: Font): void {
  const row = 8;
  panel(ctx, 12, 8, 296, 164, 1);
  font.draw(ctx, 'HELP', 20, 14, UI.highlight, 2);

  let y = 32;
  for (const [key, action] of HELP_KEYS) {
    font.draw(ctx, key, 20, y, UI.highlight);
    font.draw(ctx, action, 92, y, UI.text);
    y += row;
    if (key === 'SPACE') {
      font.draw(ctx, ATTACK_NOTE, 92, y, UI.dim);
      y += row;
    }
  }

  y += 4;
  ctx.fillStyle = UI.panelEdge;
  ctx.fillRect(18, y - 2, 284, 1);
  y += 3;
  for (const tip of HELP_TIPS) {
    font.draw(ctx, `- ${tip}`, 20, y, UI.text);
    y += row;
  }
  font.drawCentred(ctx, 'H OR ESC TO CLOSE', WIDTH / 2, HEIGHT - 17, UI.good);
}
