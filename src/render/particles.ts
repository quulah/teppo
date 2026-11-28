import type { GameState, Resource, Vec } from '../sim/types';
import { hash } from './hash';
import { HEIGHT, WIDTH, type View } from './view';

const CAP = 320;
const MOTES = 36;
const BUBBLE = 1;
const SPARK = 2;

const RESOURCE_COLOURS: Record<Resource, string> = {
  shell: '#f2d0c0',
  stone: '#c8ccd4',
  kelp: '#6bd46b',
  scrap: '#ff9b3d',
  pearl: '#ffffff',
};

export interface Particles {
  update(state: GameState, view: View, dt: number): void;
  drawMotes(ctx: CanvasRenderingContext2D, view: View): void;
  draw(ctx: CanvasRenderingContext2D, view: View): void;
}

export function createParticles(): Particles {
  const x = new Float32Array(CAP);
  const y = new Float32Array(CAP);
  const vx = new Float32Array(CAP);
  const vy = new Float32Array(CAP);
  const life = new Float32Array(CAP);
  const maxLife = new Float32Array(CAP);
  const size = new Uint8Array(CAP);
  const kind = new Uint8Array(CAP);
  const colour: string[] = Array(CAP).fill('#ffffff');
  let next = 0;
  let seed = 0x2545f491;

  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };

  function spawn(
    px: number,
    py: number,
    sx: number,
    sy: number,
    seconds: number,
    pixels: number,
    kindOf: number,
    tint: string,
  ): void {
    const i = next;
    next = (next + 1) % CAP;
    x[i] = px;
    y[i] = py;
    vx[i] = sx;
    vy[i] = sy;
    life[i] = maxLife[i] = seconds;
    size[i] = pixels;
    kind[i] = kindOf;
    colour[i] = tint;
  }

  function burst(at: Vec, count: number, tints: string[], speed: number, seconds: number): void {
    for (let n = 0; n < count; n++) {
      const angle = rand() * Math.PI * 2;
      const v = speed * (0.35 + rand() * 0.65);
      spawn(
        at.x,
        at.y,
        Math.cos(angle) * v,
        Math.sin(angle) * v,
        seconds * (0.6 + rand() * 0.4),
        rand() < 0.3 ? 2 : 1,
        SPARK,
        tints[n % tints.length],
      );
    }
  }

  function bubble(px: number, py: number): void {
    spawn(
      px,
      py,
      0,
      -(14 + rand() * 14),
      2.5 + rand() * 2,
      1 + Math.floor(rand() * 3),
      BUBBLE,
      '#dff4ff',
    );
  }

  function handleEvents(state: GameState): void {
    for (const event of state.events) {
      switch (event.type) {
        case 'collect':
          burst(event.pos, 8, [RESOURCE_COLOURS[event.resource], '#ffffff'], 40, 0.6);
          break;
        case 'attack':
          for (let n = 0; n < 3; n++)
            bubble(event.pos.x + rand() * 6 - 3, event.pos.y + rand() * 6 - 3);
          break;
        case 'hit':
          burst(event.pos, 6, ['#ffffff', '#ffe066'], 50, 0.35);
          break;
        case 'hurt':
          burst(event.pos, 10, ['#ff5e5e', '#a8284a'], 55, 0.5);
          break;
        case 'kill':
          burst(event.pos, 16, ['#ffffff', '#e58cff', '#ffe066'], 70, 0.7);
          for (let n = 0; n < 5; n++) bubble(event.pos.x + rand() * 10 - 5, event.pos.y);
          break;
        case 'spearHit':
          burst(event.pos, 8, ['#ffe066', '#ffffff'], 45, 0.4);
          break;
        case 'tetherBreak':
          burst(event.pos, 18, ['#ffe066', '#ff9b3d', '#ffffff'], 80, 0.6);
          break;
        case 'teppoArrives':
          burst(event.pos, 30, ['#5fe0d0', '#ffffff', '#2a9e8c'], 90, 1);
          break;
        case 'phase2':
          burst(event.pos, 30, ['#ff4fd8', '#ff5e5e', '#ffffff'], 90, 1);
          break;
        case 'claim':
          burst(event.pos, 48, ['#ffe066', '#ffffff', '#5fe0d0', '#ff4fd8'], 100, 1.4);
          break;
        case 'defeat':
          burst(event.pos, 32, ['#ff5e5e', '#a8284a', '#10141f'], 70, 1.2);
          break;
        case 'craft':
          burst(state.player.pos, 12, ['#ffe066', '#ffffff', '#5fe0d0'], 50, 0.7);
          break;
        default:
          break;
      }
    }
  }

  return {
    update(state, view, dt) {
      handleEvents(state);
      const { player, world } = state;
      if (rand() < dt * 3.5) bubble(player.pos.x + player.facing * 4, player.pos.y - 4);
      for (const pocket of world.airPockets) {
        const sx = pocket.pos.x - view.camX;
        const sy = pocket.pos.y - view.camY;
        if (sx < -pocket.radius || sx > WIDTH + pocket.radius) continue;
        if (sy < -pocket.radius || sy > HEIGHT + pocket.radius) continue;
        if (rand() < dt * 4)
          bubble(
            pocket.pos.x + (rand() * 2 - 1) * pocket.radius * 0.7,
            pocket.pos.y + pocket.radius * 0.5,
          );
      }

      for (let i = 0; i < CAP; i++) {
        if (life[i] <= 0) continue;
        life[i] -= dt;
        if (kind[i] === BUBBLE) vx[i] = Math.sin((maxLife[i] - life[i]) * 4 + i) * 5;
        else {
          const drag = Math.max(0, 1 - 2.5 * dt);
          vx[i] *= drag;
          vy[i] *= drag;
        }
        x[i] += vx[i] * dt;
        y[i] += vy[i] * dt;
      }
    },

    drawMotes(ctx, view) {
      ctx.fillStyle = '#dff4ff';
      for (let i = 0; i < MOTES; i++) {
        const depth = 0.3 + 0.7 * hash(i, 2);
        const px =
          (((hash(i, 0) * WIDTH -
            view.camX * depth +
            view.time * 4 * depth +
            Math.sin(view.time * 0.4 + i) * 6) %
            WIDTH) +
            WIDTH) %
          WIDTH;
        const py =
          (((hash(i, 1) * HEIGHT - view.camY * depth + view.time * 2 * depth) % HEIGHT) + HEIGHT) %
          HEIGHT;
        ctx.globalAlpha = 0.2 + 0.4 * depth;
        const s = depth > 0.8 ? 2 : 1;
        ctx.fillRect(Math.floor(px), Math.floor(py), s, s);
      }
      ctx.globalAlpha = 1;
    },

    draw(ctx, view) {
      for (let i = 0; i < CAP; i++) {
        if (life[i] <= 0) continue;
        const px = Math.round(x[i] - view.camX);
        const py = Math.round(y[i] - view.camY);
        if (px < -4 || px > WIDTH + 4 || py < -4 || py > HEIGHT + 4) continue;
        const fade = Math.min(1, (life[i] / maxLife[i]) * 2);
        ctx.fillStyle = colour[i];
        if (kind[i] === BUBBLE) {
          ctx.globalAlpha = 0.8 * fade;
          if (size[i] >= 3) {
            ctx.fillRect(px + 1, py, 1, 1);
            ctx.fillRect(px, py + 1, 1, 1);
            ctx.fillRect(px + 2, py + 1, 1, 1);
            ctx.fillRect(px + 1, py + 2, 1, 1);
          } else ctx.fillRect(px, py, size[i], size[i]);
        } else {
          ctx.globalAlpha = fade;
          ctx.fillRect(px, py, size[i], size[i]);
        }
      }
      ctx.globalAlpha = 1;
    },
  };
}
