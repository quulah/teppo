import { PLAYER, TILE } from '../sim/config';
import type { GameState, World } from '../sim/types';
import { zoneBlend } from './depth';
import {
  TEPPO_EYES,
  TEPPO_TIP,
  anglerFlare,
  lairFloor,
  teppoPoint,
  teppoProximity,
  teppoVisible,
  windupProgress,
} from './entities';
import { CLOUD_FX } from './inkclouds';
import { INK_FX } from './ink';
import { AMBIENT, DARKNESS, lerp, mixColour } from './palette';
import { LURE, diverLamp } from './sprites';
import { decorationFor, inView } from './terrain-deco';
import { HEIGHT, WIDTH, type View } from './view';

const LIGHT_SIZE = 128;
/** The diver's lamp and head lamp are always the first two lights. */
const DIVER_LIGHTS = 2;
const COLUMN = 4;
const RAY_SPACING = 26;
const RAY_SLANT = 0.4;
const RAY_FADE = 320;
/** Anglerfish lure light at rest and fully flared (end of the windup and through the lunge). */
const LURE_LIGHT = { radius: 40, flareRadius: 60, glow: 0.45, flareGlow: 0.7 };

function radial(colour: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = LIGHT_SIZE;
  const g = c.getContext('2d')!;
  const half = LIGHT_SIZE / 2;
  const gradient = g.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0, colour);
  gradient.addColorStop(0.5, colour.replace(/[\d.]+\)$/, '0.5)'));
  gradient.addColorStop(1, colour.replace(/[\d.]+\)$/, '0)'));
  g.fillStyle = gradient;
  g.fillRect(0, 0, LIGHT_SIZE, LIGHT_SIZE);
  return c;
}

export interface Lighting {
  drawRays(ctx: CanvasRenderingContext2D, view: View, world: World): void;
  /** `ink` is the squid-ink strength, 0..1. */
  drawDarkness(ctx: CanvasRenderingContext2D, view: View, state: GameState, ink: number): void;
}

export function createLighting(): Lighting {
  const dark = document.createElement('canvas');
  dark.width = WIDTH;
  dark.height = HEIGHT;
  const dk = dark.getContext('2d')!;
  dk.imageSmoothingEnabled = true;
  const hole = radial('rgba(255, 255, 255, 1)');
  const glows = new Map<string, HTMLCanvasElement>();
  const rayColumns = new WeakMap<World, Int16Array>();
  const lights = Array.from({ length: 96 }, () => ({
    x: 0,
    y: 0,
    r: 0,
    a: 0,
    glow: '',
    g: 0,
  }));

  const glowSprite = (colour: string) => {
    let sprite = glows.get(colour);
    if (!sprite) {
      sprite = radial(`rgba(${colour}, 1)`);
      glows.set(colour, sprite);
    }
    return sprite;
  };

  /** Free height in pixels below the surface per world column. */
  const columnsFor = (world: World) => {
    let columns = rayColumns.get(world);
    if (!columns) {
      columns = new Int16Array(Math.ceil((world.width * TILE) / COLUMN));
      for (let c = 0; c < columns.length; c++) {
        const tx = Math.floor((c * COLUMN) / TILE);
        let ty = 0;
        while (ty < world.height && world.tiles[ty * world.width + tx] !== 1) ty++;
        columns[c] = ty * TILE;
      }
      rayColumns.set(world, columns);
    }
    return columns;
  };

  return {
    drawRays(ctx, view, world) {
      if (view.camY > RAY_FADE) return;
      const columns = columnsFor(world);
      const gradient = ctx.createLinearGradient(0, -view.camY, 0, -view.camY + RAY_FADE);
      gradient.addColorStop(0, 'rgba(210, 240, 255, 0.3)');
      gradient.addColorStop(1, 'rgba(210, 240, 255, 0)');
      ctx.fillStyle = gradient;
      const rays = Math.ceil((world.width * TILE) / RAY_SPACING);
      for (let i = 0; i < rays; i++) {
        const x0 = i * RAY_SPACING;
        const width = 9 + 4 * Math.sin(view.time * 0.6 + i * 1.7);
        const first = Math.floor(x0 / COLUMN);
        const last = Math.min(columns.length - 1, Math.floor((x0 + width) / COLUMN));
        let length = Math.min(RAY_FADE, columns[first]);
        for (let c = first + 1; c <= last; c++) length = Math.min(length, columns[c]);
        if (length < 8) continue;
        const shift = length * RAY_SLANT;
        const sx = x0 - view.camX;
        if (sx + shift + width < 0 || sx > WIDTH) continue;
        ctx.globalAlpha = 0.55 + 0.45 * Math.sin(view.time * 0.4 + i * 2.3);
        ctx.beginPath();
        ctx.moveTo(sx, -view.camY);
        ctx.lineTo(sx + width, -view.camY);
        ctx.lineTo(sx + width + shift, length - view.camY);
        ctx.lineTo(sx + shift, length - view.camY);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },

    drawDarkness(ctx, view, state, ink) {
      const { world, player } = state;
      const blend = zoneBlend(world, view.camY + HEIGHT / 2);
      const [r, g, b] = mixColour(AMBIENT[blend.from], AMBIENT[blend.to], blend.t);
      const alpha = lerp(DARKNESS[blend.from], DARKNESS[blend.to], blend.t);

      dk.globalCompositeOperation = 'source-over';
      dk.clearRect(0, 0, WIDTH, HEIGHT);
      dk.fillStyle = `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${alpha})`;
      dk.fillRect(0, 0, WIDTH, HEIGHT);
      if (ink > 0) {
        dk.fillStyle = `rgba(4, 2, 12, ${INK_FX.darkness * ink})`;
        dk.fillRect(0, 0, WIDTH, HEIGHT);
      }
      dk.globalCompositeOperation = 'destination-out';

      let count = 0;
      const add = (x: number, y: number, radius: number, a: number, glow: string, g: number) => {
        const sx = x - view.camX;
        const sy = y - view.camY;
        if (count === lights.length) return;
        if (sx < -radius || sx > WIDTH + radius || sy < -radius || sy > HEIGHT + radius) return;
        const light = lights[count++];
        light.x = sx;
        light.y = sy;
        light.r = radius;
        light.a = a;
        light.glow = glow;
        light.g = g;
      };

      const flicker = 1 + 0.025 * Math.sin(view.time * 7) + 0.015 * Math.sin(view.time * 13);
      const lamp = player.upgrades.lamp ? PLAYER.lampLightRadius : PLAYER.lightRadius;
      const reach = lamp * (1 - INK_FX.shrink * ink);
      add(player.pos.x, player.pos.y, reach * flicker, 1, '255, 233, 160', 0.14);
      const head = diverLamp(player.facing, view.diverPitch);
      add(player.pos.x + head.x, player.pos.y + head.y, reach * 0.35, 0.9, '255, 240, 190', 0.35);

      for (const enemy of state.enemies) {
        if (enemy.kind === 'jellyfish')
          add(enemy.pos.x, enemy.pos.y, 34, 0.85, '229, 140, 255', 0.3);
        else if (enemy.kind === 'squid')
          add(enemy.pos.x, enemy.pos.y, 26, 0.6, '200, 80, 230', 0.22);
        else if (enemy.kind === 'anglerfish') {
          const flare = anglerFlare(enemy);
          add(
            enemy.pos.x + enemy.facing * LURE.x,
            enemy.pos.y + LURE.y,
            lerp(LURE_LIGHT.radius, LURE_LIGHT.flareRadius, flare),
            0.95,
            '255, 210, 63',
            lerp(LURE_LIGHT.glow, LURE_LIGHT.flareGlow, flare),
          );
        }
      }
      for (const node of state.nodes)
        if (node.kind === 'pearl') add(node.pos.x, node.pos.y, 24, 0.9, '191, 233, 255', 0.35);
      for (const pocket of world.airPockets)
        add(pocket.pos.x, pocket.pos.y, pocket.radius * 1.8, 0.35, '191, 233, 255', 0.12);
      for (const shot of state.projectiles)
        if (shot.kind === 'spear')
          add(
            shot.pos.x,
            shot.pos.y,
            22,
            0.85,
            state.teppo.phase === 2 ? '255, 79, 216' : '95, 224, 208',
            0.4,
          );
        else if (shot.from === 'teppo') add(shot.pos.x, shot.pos.y, 26, 0.9, '255, 79, 216', 0.4);
        else add(shot.pos.x, shot.pos.y, 12, 0.5, '255, 255, 255', 0.15);
      for (const cloud of state.inkClouds)
        add(
          cloud.pos.x,
          cloud.pos.y,
          cloud.radius * CLOUD_FX.glow.radius,
          CLOUD_FX.glow.strength,
          CLOUD_FX.glow.colour,
          CLOUD_FX.glow.strength,
        );
      if (teppoVisible(state, view)) {
        const glow = state.teppo.phase === 2 ? '255, 79, 216' : '95, 224, 208';
        const fade = state.teppo.state === 'gone' ? 1 - view.retreat : 1;
        const tip = teppoPoint(state, view, TEPPO_TIP);
        if (state.teppo.state === 'waiting') {
          const near = teppoProximity(state);
          add(state.teppo.pos.x, state.teppo.pos.y, 30 + 20 * near, 0.1 + 0.2 * near, glow, 0.03);
          add(tip.x, tip.y, 10 + 8 * near, 0.4 + 0.5 * near, glow, 0.15 + 0.25 * near);
          for (const eye of TEPPO_EYES) {
            const p = teppoPoint(state, view, eye);
            const k = near * near;
            add(p.x, p.y, 4 + 8 * k, 0.35 + 0.6 * k, '255, 224, 102', 0.15 + 0.35 * k);
          }
        } else {
          const flare = Math.max(windupProgress(state, 'spear'), windupProgress(state, 'lunge'));
          add(state.teppo.pos.x, state.teppo.pos.y, 70 + 25 * flare, 0.8 * fade, glow, 0.15 * fade);
          add(tip.x, tip.y, 34 + 30 * flare, 0.95 * fade, glow, (0.45 + 0.3 * flare) * fade);
        }
      }

      const { pearl, cage } = state.lair;
      const open = state.teppo.state === 'gone' ? 1 : 0.55;
      if (!pearl.taken) {
        const pulse = 1 + 0.12 * Math.sin(view.time * 2.4);
        add(pearl.pos.x, pearl.pos.y, 72 * open * pulse, 1, '255, 214, 245', 0.28);
        add(pearl.pos.x, pearl.pos.y, 20 * pulse, 1, '210, 255, 255', 0.15);
      }
      add(cage.pos.x, lairFloor(cage.pos) - 12, 40 * open, 1, '255, 190, 110', 0.45);
      for (const p of inView(decorationFor(world).glowing, view.camX, view.camY, WIDTH, HEIGHT, 24))
        add(p.x + p.w / 2, p.y + p.h / 2, 20, 0.3, p.kind.glow!, 0.16);

      const others = 1 - INK_FX.dimOthers * ink;
      for (let i = 0; i < count; i++) {
        const light = lights[i];
        dk.globalAlpha = i < DIVER_LIGHTS ? light.a : light.a * others;
        dk.drawImage(hole, light.x - light.r, light.y - light.r, light.r * 2, light.r * 2);
      }
      dk.globalAlpha = 1;
      ctx.drawImage(dark, 0, 0);

      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < count; i++) {
        const light = lights[i];
        ctx.globalAlpha = i < DIVER_LIGHTS ? light.g : light.g * others;
        const size = light.r * 1.4;
        ctx.drawImage(glowSprite(light.glow), light.x - size, light.y - size, size * 2, size * 2);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    },
  };
}
