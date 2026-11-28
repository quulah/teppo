import { PLAYER, TEPPO, TIMING } from '../sim/config';
import { scoreBreakdown } from '../sim/score';
import { encounterBegun } from '../sim/teppo';
import type { GameState, Resource } from '../sim/types';
import type { Sprites } from './atlas';
import { textWidth, type Font } from './font';
import { UI } from './palette';
import { bar, clock, panel } from './ui';
import { HEIGHT, WIDTH, type View } from './view';

const PIXELS_PER_METRE = 10;
const RESOURCES: Resource[] = ['shell', 'stone', 'kelp', 'scrap', 'pearl'];
const BAR_X = 15;
const BAR_W = 66;

export interface WeaponLabel {
  text: string;
  /** The icon is the knife: no gun, no bolts, or the rope is on. */
  knife: boolean;
  /** The gun is owned but has no bolts. */
  empty: boolean;
  colour: string;
}

export function weaponLabel(gun: boolean, ammo: number, tethered: boolean): WeaponLabel {
  if (!gun) return { text: 'KNIFE', knife: true, empty: false, colour: UI.text };
  if (tethered) return { text: 'KNIFE', knife: true, empty: false, colour: UI.highlight };
  if (ammo <= 0) return { text: 'HARPOON EMPTY', knife: true, empty: true, colour: UI.warn };
  return { text: `HARPOON X${ammo}`, knife: false, empty: false, colour: UI.good };
}

const HACK_BAR_W = 30;

/** Flashing prompt and cut progress just under the diver while roped. */
export function drawRopeHint(
  ctx: CanvasRenderingContext2D,
  font: Font,
  view: View,
  state: GameState,
): void {
  const rope = state.teppo.tether;
  if (!rope) return;
  const x = Math.round(state.player.pos.x - view.camX);
  const y = Math.min(HEIGHT - 30, Math.round(state.player.pos.y - view.camY) + 14);
  const blink = Math.floor(view.time * 5) % 2 === 0;
  font.drawCentred(ctx, 'HACK THE ROPE!', x, y, blink ? UI.highlight : '#ffffff');
  bar(ctx, x - HACK_BAR_W / 2, y + 7, HACK_BAR_W, 5, rope.hacks / TEPPO.rope.hacks, UI.highlight);
}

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

      const weapon = weaponLabel(player.upgrades.harpoon, player.ammo, teppo.tether !== null);
      panel(ctx, 2, 27, 21 + textWidth(weapon.text), 11);
      icon(ctx, weapon.knife ? sprites.knife : sprites.harpoon, 5, 28);
      const weaponColour = weapon.empty ? (blink ? UI.warn : UI.dim) : weapon.colour;
      font.draw(ctx, weapon.text, 17, 30, weaponColour);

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

      drawRopeHint(ctx, font, view, state);
      if (encounterBegun(teppo)) {
        panel(ctx, 90, 2, 140, 15);
        font.draw(ctx, 'TEPPO', 94, 4, UI.text);
        font.drawRight(ctx, String(Math.max(0, Math.ceil(teppo.hp))), 226, 4, UI.dim);
        bar(ctx, 93, 10, 134, 5, teppo.hp / TEPPO.hp, teppo.phase === 2 ? '#ff4fd8' : UI.boss);
      } else if (teppo.state !== 'gone' && state.time >= TIMING.teppoWarning) {
        panel(ctx, 70, 28, 180, 16);
        font.drawCentred(
          ctx,
          'SOMETHING STIRS BELOW',
          WIDTH / 2,
          31,
          blink ? UI.warn : '#ffffff',
          2,
        );
      }
    },
  };
}
