import type { GameState, InkCloud } from '../sim/types';
import { hash } from './hash';
import type { View } from './view';

export const CLOUD_FX = {
  minPuffs: 10,
  maxPuffs: 18,
  /** Smallest puff radius in pixels. */
  minPuff: 2,
  /** Puff radius as a fraction of the cloud radius: base plus up to `sizeSpread`. */
  sizeBase: 0.28,
  sizeSpread: 0.3,
  /** Fraction of the radius a puff moves outward per second of cloud age. */
  drift: 0.12,
  /** Swirl in radians per second, scaled per puff. */
  swirl: 0.7,
  /** Fraction of life, at the end, over which the cloud dissolves. */
  fadeFraction: 0.25,
  gush: { maxAge: 0.3, minSpeed: 40, puffs: 6, spacing: 0.55 },
  body: '#05040d',
  rim: '#3a1a5c',
  glint: '#6b3a9e',
  glow: { radius: 1.6, strength: 0.28, colour: '120, 60, 170' },
};

export interface Puff {
  angle: number;
  /** Placement 0..1 across the room left inside the cloud. */
  reach: number;
  /** 0..1 spread of the puff radius. */
  size: number;
  swirl: number;
}

export interface PuffCircle {
  x: number;
  y: number;
  r: number;
}

export function puffLayout(seed: number): Puff[] {
  const count =
    CLOUD_FX.minPuffs + Math.floor(hash(seed, 0) * (CLOUD_FX.maxPuffs - CLOUD_FX.minPuffs + 1));
  return Array.from({ length: count }, (_, i) => ({
    angle: hash(seed, i * 4 + 1) * Math.PI * 2,
    reach: Math.sqrt(hash(seed, i * 4 + 2)),
    size: hash(seed, i * 4 + 3),
    swirl: (hash(seed, i * 4 + 4) - 0.3) * 2,
  }));
}

/** Puff circle relative to the cloud centre; it always lies within `radius`. */
export function puffCircle(puff: Puff, radius: number, age: number): PuffCircle {
  const r = Math.min(
    radius,
    Math.max(CLOUD_FX.minPuff, radius * (CLOUD_FX.sizeBase + CLOUD_FX.sizeSpread * puff.size)),
  );
  const reach = Math.min(1, puff.reach + CLOUD_FX.drift * age);
  const angle = puff.angle + puff.swirl * CLOUD_FX.swirl * age;
  const dist = reach * (radius - r);
  return { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, r };
}

/** 1 until the last `fadeFraction` of life, then falling to 0. */
export function cloudFade(age: number, life: number): number {
  const start = life * (1 - CLOUD_FX.fadeFraction);
  return Math.max(0, Math.min(1, 1 - (age - start) / (life - start)));
}

function disc(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  const reach = Math.ceil(r);
  for (let dy = -reach; dy <= reach; dy++) {
    const w = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy)) + 0.5);
    if (w > 0) ctx.fillRect(cx - w, cy + dy, w * 2, 1);
  }
}

/** Hard-edged puff: purple disc, near-black disc shifted inward so the rim shows on the outward side. */
function drawPuff(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  ux: number,
  uy: number,
  seed: number,
): void {
  const cx = Math.round(x);
  const cy = Math.round(y);
  ctx.fillStyle = CLOUD_FX.rim;
  disc(ctx, cx, cy, r);
  ctx.fillStyle = CLOUD_FX.body;
  disc(ctx, Math.round(x - ux * 1.2), Math.round(y - uy * 1.2), Math.max(1, r - 1.2));
  if (r < 3) return;
  ctx.fillStyle = CLOUD_FX.glint;
  for (let n = 0; n < 2; n++) {
    const spread = (hash(seed, n) - 0.5) * 1.6;
    ctx.fillRect(
      Math.round(x + ux * (r - 0.5) - uy * spread * r * 0.6),
      Math.round(y + uy * (r - 0.5) + ux * spread * r * 0.6),
      1,
      1,
    );
  }
}

export interface InkClouds {
  draw(ctx: CanvasRenderingContext2D, view: View, state: GameState): void;
}

export function createInkClouds(): InkClouds {
  const seeds = new WeakMap<InkCloud, number>();
  const layouts = new Map<number, Puff[]>();
  let next = 1;

  const seedOf = (cloud: InkCloud) => {
    let seed = seeds.get(cloud);
    if (seed === undefined) {
      seed = next++;
      seeds.set(cloud, seed);
    }
    return seed;
  };
  const layoutOf = (seed: number) => {
    let layout = layouts.get(seed);
    if (!layout) {
      if (layouts.size > 64) layouts.clear();
      layout = puffLayout(seed);
      layouts.set(seed, layout);
    }
    return layout;
  };

  return {
    draw(ctx, view, state) {
      for (const cloud of state.inkClouds) {
        const seed = seedOf(cloud);
        const fade = cloudFade(cloud.age, cloud.life);
        if (fade <= 0) continue;
        const cx = cloud.pos.x - view.camX;
        const cy = cloud.pos.y - view.camY;
        const speed = Math.hypot(cloud.vel.x, cloud.vel.y);
        const { gush } = CLOUD_FX;
        if (cloud.age < gush.maxAge && speed > gush.minSpeed) {
          const dx = cloud.vel.x / speed;
          const dy = cloud.vel.y / speed;
          const young = 1 - cloud.age / gush.maxAge;
          for (let k = gush.puffs; k >= 1; k--) {
            const wobble = Math.sin(view.time * 9 + k * 2 + seed) * 1.5;
            const r = Math.max(1.5, cloud.radius * (0.42 - 0.05 * k));
            ctx.globalAlpha = young * (1 - k / (gush.puffs + 1));
            drawPuff(
              ctx,
              cx - dx * k * cloud.radius * gush.spacing - dy * wobble,
              cy - dy * k * cloud.radius * gush.spacing + dx * wobble,
              r,
              -dx,
              -dy,
              seed * 31 + k,
            );
          }
        }
        layoutOf(seed).forEach((puff, i) => {
          if (hash(seed, 100 + i) > fade + 0.1) return;
          const c = puffCircle(puff, cloud.radius, cloud.age);
          const len = Math.hypot(c.x, c.y) || 1;
          ctx.globalAlpha = Math.min(1, fade * 1.5);
          drawPuff(ctx, cx + c.x, cy + c.y, c.r, c.x / len, c.y / len, seed * 31 + i);
        });
      }
      ctx.globalAlpha = 1;
    },
  };
}
