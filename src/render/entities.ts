import { TILE } from '../sim/config';
import type { GameState } from '../sim/types';
import { drawSprite, type Sprites } from './atlas';
import { hash } from './hash';
import { RETREAT_SINK } from './retreat';
import { CAGE_SIZE, TEPPO_SIZE } from './sprites';
import { HEIGHT, type View } from './view';

const STEP = 1 / 60;
const KICK_SPEED = 8;
const INK_WAKE = '#7a3fb0';
const WAKE_DOTS = 3;

/** Trident tip relative to Teppo's centre when he faces right. */
export const TEPPO_TIP = { x: 14, y: -TEPPO_SIZE.h / 2 };

export function teppoVisible(state: GameState, view: View): boolean {
  if (state.teppo.state === 'gone') return view.retreat < 1;
  const lair = state.world.zones[state.world.zones.length - 1];
  return state.teppo.state !== 'waiting' || state.player.pos.y > lair.top - HEIGHT;
}

/** The cage's feet and the pearl's underside rest on the floor half a tile below their positions. */
export function lairFloor(pos: { y: number }): number {
  return pos.y + TILE / 2;
}

export function teppoFacing(state: GameState): -1 | 1 {
  return state.player.pos.x < state.teppo.pos.x ? -1 : 1;
}

export interface Entities {
  drawCage(ctx: CanvasRenderingContext2D, view: View, state: GameState): void;
  /** Drawn after the darkness pass: the pearl is a light source, not lit. */
  drawPearl(ctx: CanvasRenderingContext2D, view: View, state: GameState): void;
  drawNodes(ctx: CanvasRenderingContext2D, view: View, state: GameState): void;
  drawEnemies(ctx: CanvasRenderingContext2D, view: View, state: GameState): void;
  drawTeppo(ctx: CanvasRenderingContext2D, view: View, state: GameState): void;
  drawDiver(ctx: CanvasRenderingContext2D, view: View, state: GameState): void;
  drawProjectiles(ctx: CanvasRenderingContext2D, view: View, state: GameState, alpha: number): void;
}

export function createEntities(sprites: Sprites): Entities {
  return {
    drawCage(ctx, view, state) {
      const { cage } = state.lair;
      const frame = sprites.lair.cage[Math.floor(view.time * 1.5) % sprites.lair.cage.length];
      drawSprite(
        ctx,
        frame,
        cage.pos.x - view.camX,
        lairFloor(cage.pos) - CAGE_SIZE.h / 2 - view.camY,
        1,
      );
    },

    drawPearl(ctx, view, state) {
      const { pearl } = state.lair;
      if (pearl.taken) return;
      drawSprite(
        ctx,
        sprites.lair.pearl,
        pearl.pos.x - view.camX,
        pearl.pos.y - view.camY + Math.sin(view.time * 1.5),
        1,
      );
    },

    drawNodes(ctx, view, state) {
      state.nodes.forEach((node, i) => {
        const bob = Math.sin(view.time * 2 + hash(i, 5) * 6.28);
        drawSprite(
          ctx,
          sprites.nodes[node.kind],
          node.pos.x - view.camX,
          node.pos.y - view.camY + bob,
          1,
        );
      });
    },

    drawEnemies(ctx, view, state) {
      state.enemies.forEach((enemy, i) => {
        const set = sprites.enemies[enemy.kind];
        const frames = enemy.hostile ? set.alert : set.calm;
        const squid = enemy.kind === 'squid';
        const frame =
          squid && enemy.flee > 0
            ? frames[frames.length - 1]
            : frames[Math.floor(view.time * 5 + i) % (squid ? frames.length - 1 : frames.length)];
        const stunned = enemy.stun > 0 && Math.floor(view.time * 20) % 2 === 0;
        if (stunned) ctx.globalAlpha = 0.5;
        drawSprite(ctx, frame, enemy.pos.x - view.camX, enemy.pos.y - view.camY, enemy.facing);
        ctx.globalAlpha = 1;
      });
    },

    drawTeppo(ctx, view, state) {
      if (!teppoVisible(state, view)) return;
      const { teppo, player } = state;
      const gone = teppo.state === 'gone';
      const tx = teppo.pos.x - view.camX;
      const ty = teppo.pos.y - view.camY + (gone ? view.retreat * RETREAT_SINK : 0);
      if (teppo.tether) {
        const px = player.pos.x - view.camX;
        const py = player.pos.y - view.camY;
        const length = Math.hypot(px - tx, py - ty);
        const dots = Math.floor(length / 3);
        for (let n = 0; n <= dots; n++) {
          const t = dots ? n / dots : 0;
          const wobble = Math.sin(view.time * 12 + n * 0.8) * 1.5;
          ctx.fillStyle = n % 2 === 0 ? '#ffe066' : '#ff9b3d';
          ctx.fillRect(
            Math.round(tx + (px - tx) * t + wobble),
            Math.round(ty + (py - ty) * t),
            2,
            2,
          );
        }
      }
      const look =
        teppo.state === 'stunned'
          ? sprites.teppo.stunned
          : teppo.phase === 2
            ? sprites.teppo.enraged
            : sprites.teppo.normal;
      if (gone) ctx.globalAlpha = 1 - view.retreat;
      drawSprite(ctx, look, tx, ty, teppoFacing(state));
      ctx.globalAlpha = 1;
    },

    drawDiver(ctx, view, state) {
      const { player } = state;
      if (player.hp > 0 && player.invulnerable > 0 && Math.floor(view.time * 20) % 2 !== 0) return;
      const swimming = Math.hypot(player.vel.x, player.vel.y) > KICK_SPEED;
      const frame = swimming ? Math.floor(view.time * 7) % sprites.diver.length : 0;
      const bob = swimming ? 0 : Math.sin(view.time * 2.5);
      drawSprite(
        ctx,
        sprites.diver[frame],
        player.pos.x - view.camX,
        player.pos.y - view.camY + bob,
        player.facing,
      );
    },

    drawProjectiles(ctx, view, state, alpha) {
      for (const shot of state.projectiles) {
        const x = shot.pos.x + shot.vel.x * alpha * STEP - view.camX;
        const y = shot.pos.y + shot.vel.y * alpha * STEP - view.camY;
        if (shot.from === 'player') drawSprite(ctx, sprites.harpoon, x, y, shot.vel.x);
        else if (shot.from === 'teppo') drawSprite(ctx, sprites.bolt, x, y, 1);
        else {
          const speed = Math.hypot(shot.vel.x, shot.vel.y) || 1;
          ctx.fillStyle = INK_WAKE;
          for (let n = 1; n <= WAKE_DOTS; n++) {
            ctx.globalAlpha = 0.7 - n * 0.2;
            const wobble = Math.sin(view.time * 14 + n * 2) * 1.2;
            ctx.fillRect(
              Math.round(x - (shot.vel.x / speed) * n * 4 - (shot.vel.y / speed) * wobble),
              Math.round(y - (shot.vel.y / speed) * n * 4 + (shot.vel.x / speed) * wobble),
              n < 3 ? 2 : 1,
              n < 3 ? 2 : 1,
            );
          }
          ctx.globalAlpha = 1;
          drawSprite(ctx, sprites.ink, x, y, 1);
        }
      }
    },
  };
}
