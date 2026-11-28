import { PLAYER, TEPPO, TIMING } from '../sim/config';
import { scoreBreakdown } from '../sim/score';
import { encounterBegun } from '../sim/teppo';
import type { GameState, Resource } from '../sim/types';
import type { Sprites } from './atlas';
import type { Font } from './font';
import { UI } from './palette';
import { bar, clock, panel } from './ui';
import { HEIGHT, WIDTH, type View } from './view';

const PIXELS_PER_METRE = 10;
const RESOURCES: Resource[] = ['shell', 'stone', 'kelp', 'scrap', 'pearl'];
const BAR_X = 15;
const BAR_W = 66;

export interface Hud {
  draw(ctx: CanvasRenderingContext2D, view: View, state: GameState): void;
}

export function createHud(font: Font, sprites: Sprites): Hud {
  const icon = (
    ctx: CanvasRenderingContext2D,
    sprite: { w: number; h: number; right: HTMLCanvasElement },
    x: number,
    y: number,
  ) => ctx.drawImage(sprite.right, x, y + Math.round((7 - sprite.h) / 2));

  return {
    draw(ctx, view, state) {
      const { player, teppo } = state;
      const blink = Math.floor(view.time * 4) % 2 === 0;
      const low = player.oxygen < player.oxygenMax * PLAYER.lowOxygenFraction;
      const hurt = player.hp < PLAYER.hp * 0.25;

      panel(ctx, 2, 2, 82, 23);
      font.draw(ctx, 'HP', 5, 5, hurt && blink ? UI.warn : UI.text);
      bar(ctx, BAR_X, 4, BAR_W, 7, player.hp / PLAYER.hp, UI.hp);
      font.draw(ctx, String(Math.ceil(player.hp)), BAR_X + 3, 5, '#ffffff');
      font.draw(ctx, 'O2', 5, 15, low && blink ? UI.warn : UI.text);
      bar(
        ctx,
        BAR_X,
        14,
        BAR_W,
        7,
        player.oxygen / player.oxygenMax,
        low && blink ? UI.warn : UI.oxygen,
      );
      font.draw(ctx, String(Math.ceil(player.oxygen)), BAR_X + 3, 15, '#ffffff');

      const harpoon = player.upgrades.harpoon;
      panel(ctx, 2, 27, 50, 11);
      icon(ctx, harpoon ? sprites.harpoon : sprites.knife, 5, 28);
      font.draw(ctx, harpoon ? 'HARPOON' : 'KNIFE', 17, 30, harpoon ? UI.good : UI.text);

      panel(ctx, WIDTH - 84, 2, 82, 23);
      font.drawRight(ctx, `${Math.floor(player.pos.y / PIXELS_PER_METRE)}M`, WIDTH - 5, 5, UI.text);
      font.drawRight(ctx, clock(state.time), WIDTH - 5, 12, UI.dim);
      font.drawRight(ctx, `SCORE ${scoreBreakdown(state).total}`, WIDTH - 5, 19, UI.highlight);

      const items = RESOURCES.length + 1 + (player.upgrades.ward ? 1 : 0);
      panel(ctx, 2, HEIGHT - 13, 4 + items * 24, 11);
      let x = 5;
      for (const kind of RESOURCES) {
        const count = player.inventory[kind];
        ctx.globalAlpha = count > 0 ? 1 : 0.4;
        icon(ctx, sprites.nodes[kind], x, HEIGHT - 11);
        font.draw(ctx, `x${count}`, x + 9, HEIGHT - 10, UI.text);
        x += 24;
      }
      ctx.globalAlpha = player.salves > 0 ? 1 : 0.4;
      icon(ctx, sprites.salve, x + 1, HEIGHT - 11);
      font.draw(ctx, `x${player.salves}`, x + 9, HEIGHT - 10, UI.text);
      x += 24;
      ctx.globalAlpha = 1;
      if (player.upgrades.ward) {
        icon(ctx, sprites.ward, x, HEIGHT - 11);
        font.draw(ctx, `x${player.wardCharges}`, x + 9, HEIGHT - 10, UI.good);
      }

      if (encounterBegun(teppo)) {
        panel(ctx, 90, 2, 140, 15);
        font.draw(ctx, 'TEPPO', 94, 4, UI.text);
        font.drawRight(ctx, String(Math.max(0, Math.ceil(teppo.hp))), 226, 4, UI.dim);
        bar(ctx, 93, 10, 134, 5, teppo.hp / TEPPO.hp, teppo.phase === 2 ? '#ff4fd8' : UI.boss);
      } else if (teppo.state !== 'gone' && state.time >= TIMING.teppoWarning) {
        const seconds = Math.max(0, Math.ceil(TIMING.teppoArrival - state.time));
        panel(ctx, 100, 28, 120, 21);
        font.drawCentred(ctx, 'TEPPO COMES', WIDTH / 2, 31, blink ? UI.warn : '#ffffff', 2);
        font.drawCentred(ctx, `IN ${seconds}S`, WIDTH / 2, 42, UI.dim);
      }
    },
  };
}
