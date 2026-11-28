import { TILE } from '../sim/config';
import type { GameState } from '../sim/types';
import { DIVER_STEPS, drawRotated, drawSprite, type Sprites } from './atlas';
import { hash } from './hash';
import { createTracker } from './motion';
import { RETREAT_SINK } from './retreat';
import { clamp, easeAngle, snapAngle } from './rotate';
import { CAGE_SIZE, SQUID_JET_FRAMES, TEPPO_SIZE } from './sprites';
import { HEIGHT, type View } from './view';

const STEP = 1 / 60;
/** Below this speed (px/s) a creature counts as idle and drifts rather than swims. */
const IDLE_SPEED = 8;
const DEG = Math.PI / 180;
const DIVER_IDLE_PITCH = -15 * DEG;
const SHARK_MAX_PITCH = 30 * DEG;
const SQUID_IDLE_TILT = 15 * DEG;
const TURN_RATE = 8;
const SQUID_PULSE = 4;
const SQUID_FLEE_PULSE = 10;
const SQUID_WAVE = 2.5;
/** Flipper sweep per frame index: up, level, down, level. */
const KICK_CYCLE = [0, 1, 2, 1];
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
  /** Eases the diver's pitch and sets `view.diverPitch`; call before lighting reads it. Safe to repeat within a frame. */
  trackDiver(view: View, state: GameState): void;
  drawProjectiles(ctx: CanvasRenderingContext2D, view: View, state: GameState, alpha: number): void;
}

export function createEntities(sprites: Sprites): Entities {
  const diverTracks = createTracker();
  const squidTracks = createTracker();
  const sharkTracks = createTracker();

  function trackDiver(view: View, state: GameState) {
    const { player } = state;
    const track = diverTracks.update(player, player.pos, view.time);
    const speed = Math.hypot(player.vel.x, player.vel.y);
    const target =
      speed > IDLE_SPEED
        ? clamp(Math.atan2(player.vel.y, Math.abs(player.vel.x)), -Math.PI / 2, Math.PI / 2)
        : DIVER_IDLE_PITCH;
    track.angle = track.fresh ? target : easeAngle(track.angle, target, TURN_RATE, track.dt);
    track.phase += track.dt * (2 + speed / 10);
    view.diverPitch = snapAngle(track.angle, DIVER_STEPS);
    return { track, speed };
  }

  return {
    trackDiver(view, state) {
      trackDiver(view, state);
    },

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
        const stunned = enemy.stun > 0 && Math.floor(view.time * 20) % 2 === 0;
        if (stunned) ctx.globalAlpha = 0.5;
        const x = enemy.pos.x - view.camX;
        const y = enemy.pos.y - view.camY;
        if (enemy.kind === 'squid') {
          const set = sprites.rotating.squid;
          const track = squidTracks.update(enemy, enemy.pos, view.time);
          const moving = Math.hypot(track.vx, track.vy) > IDLE_SPEED;
          const target = moving
            ? Math.atan2(track.vy, track.vx)
            : -Math.PI / 2 + enemy.facing * SQUID_IDLE_TILT;
          track.angle = track.fresh ? target : easeAngle(track.angle, target, TURN_RATE, track.dt);
          track.phase +=
            track.dt * (moving ? (enemy.flee > 0 ? SQUID_FLEE_PULSE : SQUID_PULSE) : SQUID_WAVE);
          const frame = moving
            ? Math.floor(track.phase) % SQUID_JET_FRAMES
            : SQUID_JET_FRAMES + (Math.floor(track.phase) % 2);
          drawRotated(ctx, enemy.hostile ? set.alert : set.calm, frame, track.angle, x, y);
        } else if (enemy.kind === 'shark') {
          const set = sprites.rotating.shark;
          const track = sharkTracks.update(enemy, enemy.pos, view.time);
          const moving = Math.hypot(track.vx, track.vy) > IDLE_SPEED;
          const target = moving
            ? clamp(Math.atan2(track.vy, Math.abs(track.vx)), -SHARK_MAX_PITCH, SHARK_MAX_PITCH)
            : 0;
          track.angle = track.fresh ? target : easeAngle(track.angle, target, TURN_RATE, track.dt);
          const frame = Math.floor(view.time * 5 + i);
          drawRotated(
            ctx,
            enemy.hostile ? set.alert : set.calm,
            frame,
            track.angle,
            x,
            y,
            enemy.facing,
          );
        } else {
          const set = sprites.enemies[enemy.kind];
          const frames = enemy.hostile ? set.alert : set.calm;
          drawSprite(
            ctx,
            frames[Math.floor(view.time * 5 + i) % frames.length],
            x,
            y,
            enemy.facing,
          );
        }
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
      const { track, speed } = trackDiver(view, state);
      const bob = speed > IDLE_SPEED ? 0 : Math.sin(view.time * 2.5);
      drawRotated(
        ctx,
        sprites.diver,
        KICK_CYCLE[Math.floor(track.phase) % KICK_CYCLE.length],
        track.angle,
        player.pos.x - view.camX,
        player.pos.y - view.camY + bob,
        player.facing,
      );
    },

    drawProjectiles(ctx, view, state, alpha) {
      for (const shot of state.projectiles) {
        const x = shot.pos.x + shot.vel.x * alpha * STEP - view.camX;
        const y = shot.pos.y + shot.vel.y * alpha * STEP - view.camY;
        if (shot.from === 'player')
          drawRotated(ctx, sprites.spear, 0, Math.atan2(shot.vel.y, shot.vel.x), x, y);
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
