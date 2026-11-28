import { ENEMIES, PLAYER, TEPPO, TILE } from '../sim/config';
import type { Enemy, GameState, Vec } from '../sim/types';
import { DIVER_STEPS, TEPPO_STEPS, drawRotated, drawSprite, type Sprites } from './atlas';
import { hash } from './hash';
import { createTracker } from './motion';
import { RETREAT_SINK } from './retreat';
import { clamp, easeAngle, snapAngle } from './rotate';
import {
  aimAlpha,
  drawRope,
  frayFraction,
  ropePoints,
  ropeShape,
  ropeTension,
  type RopeShape,
} from './rope';
import {
  ANGLER_OPEN_FRAME,
  CAGE_SIZE,
  SHARK_OPEN_FRAME,
  SQUID_JET_FRAMES,
  TEPPO_SIZE,
  TURTLE_LEVEL_FRAME,
} from './sprites';
import { HEIGHT, type View } from './view';

const STEP = 1 / 60;
/** Below this speed (px/s) a creature counts as idle and drifts rather than swims. */
const IDLE_SPEED = 8;
const DEG = Math.PI / 180;
const DIVER_IDLE_PITCH = -15 * DEG;
const SHARK_MAX_PITCH = 30 * DEG;
const TURTLE_MAX_PITCH = 20 * DEG;
/** Flipper strokes per second while swimming, and the slow drift rate when idle. */
const TURTLE_STROKE = 1.6;
const TURTLE_DRIFT = 0.4;
/** Flipper pose per stroke phase step: raised, level, swept down, level. */
const TURTLE_CYCLE = [0, 1, 2, 1];
const SQUID_IDLE_TILT = 15 * DEG;
const TURN_RATE = 8;
const SHARK_BITE_REACH = ENEMIES.shark.radius + PLAYER.radius + 6;
/** Open/closed toggles per second: six full chomps. */
const CHOMP_TOGGLES = 12;
const SQUID_PULSE = 4;
const SQUID_FLEE_PULSE = 10;
const SQUID_WAVE = 2.5;
/** Flipper sweep per frame index: up, level, down, level. */
const KICK_CYCLE = [0, 1, 2, 1];

/** Points relative to Teppo's centre when he faces right and is level. */
export const TEPPO_TIP = { x: 14, y: -TEPPO_SIZE.h / 2 };
export const TEPPO_HAND = { x: 14, y: 0 };
export const TEPPO_EYES: Vec[] = [
  { x: -2, y: -13.5 },
  { x: 3, y: -13.5 },
];
const TILT_MAX = 18 * DEG;
const TILT_SPEED = 40;
const UNDULATE = 6 * DEG;
const FACE_SPEED = 4;
const AIM_LENGTH = 220;
const GHOSTS = [
  { gap: 9, alpha: 0.4 },
  { gap: 18, alpha: 0.26 },
  { gap: 27, alpha: 0.14 },
];
const EYE_NEAR = 260;

export function teppoVisible(state: GameState, view: View): boolean {
  if (state.teppo.state === 'gone') return view.retreat < 1;
  const lair = state.world.zones[state.world.zones.length - 1];
  return state.teppo.state !== 'waiting' || state.player.pos.y > lair.top - HEIGHT;
}

/** Faces where he swims, or at the diver while holding still. */
export function teppoFacing(state: GameState): -1 | 1 {
  const { vel, pos } = state.teppo;
  if (Math.abs(vel.x) > FACE_SPEED) return vel.x < 0 ? -1 : 1;
  return state.player.pos.x < pos.x ? -1 : 1;
}

/** World position of a right-facing offset from Teppo's centre, following his facing and tilt. */
export function teppoPoint(state: GameState, view: View, off: Vec): Vec {
  const face = teppoFacing(state);
  const cos = Math.cos(view.teppoPitch);
  const sin = Math.sin(view.teppoPitch);
  return {
    x: state.teppo.pos.x + face * (off.x * cos - off.y * sin),
    y: state.teppo.pos.y + off.x * sin + off.y * cos,
  };
}

/** 0 far from the diver to 1 beside him. */
export function teppoProximity(state: GameState): number {
  const { pos } = state.teppo;
  const d = Math.hypot(state.player.pos.x - pos.x, state.player.pos.y - pos.y);
  return clamp(1 - d / EYE_NEAR, 0, 1);
}

/** 0..1 through a windup of `kind`, else 0. */
export function windupProgress(state: GameState, kind: 'spear' | 'lunge'): number {
  const action = state.teppo.action;
  if (action?.kind !== kind || action.phase !== 'windup') return 0;
  const total = kind === 'spear' ? TEPPO.spear.windup : TEPPO.lunge.windup;
  return clamp(1 - action.timer / total, 0, 1);
}

/** 0..1 through an anglerfish's windup, 1 while it lunges, else 0. */
export function anglerFlare(enemy: Enemy): number {
  if (enemy.windup > 0) return clamp(1 - enemy.windup / ENEMIES.anglerfish.windup, 0, 1);
  return enemy.hostile ? 1 : 0;
}

const teppoGlow = (state: GameState) => (state.teppo.phase === 2 ? '#ff4fd8' : '#5fe0d0');

/** The cage's feet and the pearl's underside rest on the floor half a tile below their positions. */
export function lairFloor(pos: { y: number }): number {
  return pos.y + TILE / 2;
}

export interface Entities {
  drawCage(ctx: CanvasRenderingContext2D, view: View, state: GameState): void;
  /** Drawn after the darkness pass: the pearl is a light source, not lit. */
  drawPearl(ctx: CanvasRenderingContext2D, view: View, state: GameState): void;
  drawNodes(ctx: CanvasRenderingContext2D, view: View, state: GameState): void;
  drawEnemies(ctx: CanvasRenderingContext2D, view: View, state: GameState): void;
  drawTeppo(ctx: CanvasRenderingContext2D, view: View, state: GameState): void;
  /** Drawn after the darkness pass: ropes, telegraphs, his eyes and trident flare glow rather than being lit. */
  drawTeppoFx(ctx: CanvasRenderingContext2D, view: View, state: GameState, alpha: number): void;
  drawDiver(ctx: CanvasRenderingContext2D, view: View, state: GameState): void;
  /** Eases the diver's pitch and sets `view.diverPitch`; call before lighting reads it. Safe to repeat within a frame. */
  trackDiver(view: View, state: GameState): void;
  drawProjectiles(ctx: CanvasRenderingContext2D, view: View, state: GameState, alpha: number): void;
}

export function createEntities(sprites: Sprites): Entities {
  const diverTracks = createTracker();
  const squidTracks = createTracker();
  const sharkTracks = createTracker();
  const turtleTracks = createTracker();
  const teppoTracks = createTracker();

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
          const { pos } = state.player;
          const chewing =
            enemy.hostile &&
            Math.hypot(enemy.pos.x - pos.x, enemy.pos.y - pos.y) < SHARK_BITE_REACH;
          const jaws = chewing && Math.floor(view.time * CHOMP_TOGGLES) % 2 === 0;
          const frame = (jaws ? SHARK_OPEN_FRAME : 0) + (Math.floor(view.time * 5 + i) % 2);
          drawRotated(
            ctx,
            enemy.hostile ? set.alert : set.calm,
            frame,
            track.angle,
            x,
            y,
            enemy.facing,
          );
        } else if (enemy.kind === 'turtle') {
          const set = sprites.rotating.turtle;
          const track = turtleTracks.update(enemy, enemy.pos, view.time);
          const moving = Math.hypot(track.vx, track.vy) > IDLE_SPEED;
          const target = moving
            ? clamp(Math.atan2(track.vy, Math.abs(track.vx)), -TURTLE_MAX_PITCH, TURTLE_MAX_PITCH)
            : 0;
          track.angle = track.fresh ? target : easeAngle(track.angle, target, TURN_RATE, track.dt);
          track.phase += track.dt * (moving ? TURTLE_STROKE : TURTLE_DRIFT) * TURTLE_CYCLE.length;
          const frame = moving
            ? TURTLE_CYCLE[Math.floor(track.phase) % TURTLE_CYCLE.length]
            : TURTLE_LEVEL_FRAME + (Math.floor(track.phase / 2) % 2 === 0 ? 0 : -1);
          drawRotated(
            ctx,
            enemy.hostile ? set.alert : set.calm,
            frame,
            track.angle,
            x,
            y,
            enemy.facing,
          );
        } else if (enemy.kind === 'anglerfish') {
          const set = sprites.enemies.anglerfish;
          const striking = enemy.windup > 0 || enemy.hostile;
          const frame = (striking ? ANGLER_OPEN_FRAME : 0) + (Math.floor(view.time * 5 + i) % 2);
          drawSprite(ctx, (striking ? set.alert : set.calm)[frame], x, y, enemy.facing);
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
      const { teppo } = state;
      const gone = teppo.state === 'gone';
      const tx = teppo.pos.x - view.camX;
      const ty = teppo.pos.y - view.camY + (gone ? view.retreat * RETREAT_SINK : 0);
      const track = teppoTracks.update(teppo, teppo.pos, view.time);
      const target =
        -clamp(teppo.vel.y / TILT_SPEED, -1, 1) * TILT_MAX + Math.sin(view.time * 2.4) * UNDULATE;
      track.angle = track.fresh ? target : easeAngle(track.angle, target, TURN_RATE, track.dt);
      view.teppoPitch = snapAngle(track.angle, TEPPO_STEPS);
      const look =
        teppo.state === 'stunned'
          ? sprites.teppo.stunned
          : teppo.phase === 2
            ? sprites.teppo.enraged
            : sprites.teppo.normal;
      const face = teppoFacing(state);
      const fade = gone ? 1 - view.retreat : 1;
      const action = teppo.action;
      if (action?.kind === 'lunge' && action.phase === 'active')
        for (const ghost of GHOSTS) {
          ctx.globalAlpha = ghost.alpha * fade;
          drawRotated(
            ctx,
            look,
            0,
            view.teppoPitch,
            tx - action.aim.x * ghost.gap,
            ty - action.aim.y * ghost.gap,
            face,
          );
        }
      ctx.globalAlpha = fade;
      drawRotated(ctx, look, 0, view.teppoPitch, tx, ty, face);
      ctx.globalAlpha = 1;
    },

    drawTeppoFx(ctx, view, state, alpha) {
      if (!teppoVisible(state, view)) return;
      const { teppo, player } = state;
      const gone = teppo.state === 'gone';
      const fade = gone ? 1 - view.retreat : 1;
      const hand = teppoPoint(state, view, TEPPO_HAND);
      const glow = teppoGlow(state);
      const dot = (p: Vec, colour: string, a: number, w = 1, h = 1) => {
        ctx.globalAlpha = a * fade;
        ctx.fillStyle = colour;
        ctx.fillRect(Math.round(p.x - view.camX), Math.round(p.y - view.camY), w, h);
      };
      const rope = (to: Vec, shape: RopeShape, fray: number, glint = false) => {
        ctx.globalAlpha = fade;
        drawRope(ctx, ropePoints(hand, to, shape, view.time), view.camX, view.camY, fray, glint);
      };

      for (const shot of state.projectiles) {
        if (shot.from !== 'teppo' || shot.kind !== 'spear') continue;
        const speed = Math.hypot(shot.vel.x, shot.vel.y) || 1;
        const tail = {
          x: shot.pos.x + shot.vel.x * alpha * STEP - (shot.vel.x / speed) * 7,
          y: shot.pos.y + shot.vel.y * alpha * STEP - (shot.vel.y / speed) * 7,
        };
        rope(tail, { sag: 4, wobble: 1.5, speed: 9 }, 0);
      }

      if (teppo.tether) {
        const { phase, timer, hacks } = teppo.tether;
        const tension = ropeTension(phase, timer);
        const glint = phase === 'reel' && Math.floor(view.time * 14) % 2 === 0;
        rope(player.pos, ropeShape(tension), frayFraction(hacks, TEPPO.rope.hacks), glint);
      }

      const spear = windupProgress(state, 'spear');
      const lunge = windupProgress(state, 'lunge');
      if (spear > 0 && teppo.action) {
        const { aim, timer } = teppo.action;
        const a = aimAlpha(timer, TEPPO.spear.windup, view.time);
        for (let s = 8; s < AIM_LENGTH; s += 2) {
          const fadeOut = 1 - (0.75 * s) / AIM_LENGTH;
          const p = { x: hand.x + aim.x * s, y: hand.y + aim.y * s };
          dot(p, s % 8 < 2 ? '#ffffff' : glow, a * fadeOut);
          dot({ x: p.x - aim.y, y: p.y + aim.x }, glow, a * fadeOut * 0.4);
          dot({ x: p.x + aim.y, y: p.y - aim.x }, glow, a * fadeOut * 0.4);
        }
      }
      if (lunge > 0) {
        const radius = 34 - 12 * lunge + 2 * Math.sin(view.time * 24);
        const points = 36;
        const spin = Math.floor(view.time * 12);
        for (let i = 0; i < points; i++) {
          if ((i + spin) % 3 === 2) continue;
          const angle = (i / points) * Math.PI * 2;
          dot(
            {
              x: teppo.pos.x + Math.cos(angle) * radius,
              y: teppo.pos.y + Math.sin(angle) * radius * 1.2,
            },
            i % 2 === 0 ? '#ff5e5e' : '#ffe066',
            0.55 + 0.45 * lunge,
            2,
            2,
          );
        }
      }

      const near = teppoProximity(state);
      const blinking = teppo.state === 'waiting' && view.time % 4.3 < 0.12;
      if ((teppo.state === 'waiting' || lunge > 0) && !blinking) {
        const strength = lunge > 0 ? 1 : 0.3 + 0.7 * near;
        const eye = lunge > 0 ? '#ff5e5e' : '#ffe066';
        for (const off of TEPPO_EYES) {
          const p = teppoPoint(state, view, off);
          dot({ x: p.x - 1, y: p.y - 1 }, eye, 0.25 * strength, 3, 3);
          dot({ x: p.x - 0.5, y: p.y - 0.5 }, lunge > 0 ? '#ffffff' : '#fff2a8', strength, 1, 1);
          dot({ x: p.x - 0.5, y: p.y + 0.5 }, eye, strength, 1, 1);
        }
      }

      const flare = Math.max(spear, lunge);
      const tip = teppoPoint(state, view, TEPPO_TIP);
      if (teppo.state === 'waiting')
        dot({ x: tip.x - 0.5, y: tip.y }, glow, 0.25 + 0.5 * near, 1, 2);
      if (flare > 0) {
        const reach = 1 + Math.round(3 * flare);
        const pulse = 0.6 + 0.4 * Math.sin(view.time * 40);
        dot({ x: tip.x - 1, y: tip.y - 1 }, glow, 0.35 * pulse, 3, 3);
        dot({ x: tip.x - reach, y: tip.y }, '#ffffff', pulse, reach * 2 + 1, 1);
        dot({ x: tip.x, y: tip.y - reach }, '#ffffff', pulse, 1, reach * 2 + 1);
      }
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
        else if (shot.kind === 'spear') {
          const set =
            state.teppo.phase === 2 ? sprites.teppoSpear.enraged : sprites.teppoSpear.normal;
          drawRotated(ctx, set, 0, Math.atan2(shot.vel.y, shot.vel.x), x, y);
        } else drawSprite(ctx, sprites.bolt, x, y, 1);
      }
    },
  };
}
