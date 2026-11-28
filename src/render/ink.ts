import type { GameState } from '../sim/types';
import { hash } from './hash';
import { HEIGHT, WIDTH } from './view';

export const INK_FX = {
  /** Seconds to reach full strength. */
  ramp: 0.25,
  /** Remaining ink seconds below which the effect eases out. */
  ease: 1,
  /** Extra black over the darkness layer at full strength. */
  darkness: 0.4,
  /** Fraction of the diver's light radius lost at full strength. */
  shrink: 0.3,
  /** Fraction of every other light's strength lost at full strength. */
  dimOthers: 0.6,
  veil: {
    /** Pixels from the diver where the haze ends and the black begins, at full strength and at strength 0. */
    inner: { full: 28, none: 130 },
    outer: { full: 70, none: 260 },
    /** Veil opacity inside the inner radius and beyond the outer radius, at full strength. */
    innerAlpha: 0.2,
    outerAlpha: 0.97,
    innerColour: [44, 34, 62],
    outerColour: [0, 0, 0],
  },
};

const WISPS = 9;
const WISP_SIZE = 96;

/** Moves the effect level toward the target set by the ink left; rising is rate-limited so a refresh never flashes. */
export function stepInk(level: number, inked: number, dt: number): number {
  const target = Math.max(0, Math.min(1, inked / INK_FX.ease));
  return target > level ? Math.min(target, level + dt / INK_FX.ramp) : target;
}

export interface InkTracker {
  update(state: GameState, dt: number): number;
}

/** A state first seen is taken at face value, so a loaded or restarted scene starts clear. */
export function createInkTracker(): InkTracker {
  let seen: GameState | null = null;
  let level = 0;
  return {
    update(state, dt) {
      if (state !== seen) level = 0;
      seen = state;
      level = stepInk(level, state.player.inked, dt);
      return level;
    },
  };
}

const VEIL_STOPS = 12;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function veilRadii(strength: number): { inner: number; outer: number } {
  const { inner, outer } = INK_FX.veil;
  return {
    inner: mix(inner.none, inner.full, strength),
    outer: mix(outer.none, outer.full, strength),
  };
}

/** Veil opacity at `dist` pixels from the diver: faint close by, near-opaque beyond the outer radius, none at strength 0. */
export function veilAlpha(dist: number, strength: number): number {
  const { innerAlpha, outerAlpha } = INK_FX.veil;
  const { inner, outer } = veilRadii(strength);
  const u = Math.max(0, Math.min(1, (dist - inner) / (outer - inner)));
  return strength * mix(innerAlpha, outerAlpha, u * u * (3 - 2 * u));
}

/** Fills the screen with the veil centred on (x, y); the HUD draws afterwards. */
export function drawInkVeil(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  strength: number,
): void {
  if (strength <= 0) return;
  const { outer } = veilRadii(strength);
  const { innerColour, outerColour } = INK_FX.veil;
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, outer);
  for (let i = 0; i <= VEIL_STOPS; i++) {
    const t = i / VEIL_STOPS;
    const alpha = veilAlpha(t * outer, strength);
    const k = alpha / (strength * INK_FX.veil.outerAlpha);
    const [r, g, b] = innerColour.map((c, n) => Math.round(mix(c, outerColour[n], Math.min(1, k))));
    gradient.addColorStop(t, `rgba(${r}, ${g}, ${b}, ${alpha})`);
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

export interface InkWisps {
  draw(ctx: CanvasRenderingContext2D, time: number, strength: number): void;
}

/** Soft dark blobs drifting at the screen edges. */
export function createInkWisps(): InkWisps {
  const blob = document.createElement('canvas');
  blob.width = blob.height = WISP_SIZE;
  const g = blob.getContext('2d')!;
  const half = WISP_SIZE / 2;
  const gradient = g.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0, 'rgba(38, 14, 70, 0.95)');
  gradient.addColorStop(0.5, 'rgba(30, 10, 56, 0.6)');
  gradient.addColorStop(1, 'rgba(30, 10, 56, 0)');
  g.fillStyle = gradient;
  g.fillRect(0, 0, WISP_SIZE, WISP_SIZE);

  return {
    draw(ctx, time, strength) {
      if (strength <= 0) return;
      ctx.imageSmoothingEnabled = true;
      for (let i = 0; i < WISPS; i++) {
        const side = i % 4;
        const along = hash(i, 3);
        const size = 70 + hash(i, 4) * 60;
        const phase = hash(i, 5) * 6.28;
        const drift = Math.sin(time * 0.35 + phase) * 16;
        const sway = Math.cos(time * 0.27 + phase * 1.7) * 12;
        const x = side === 0 ? sway : side === 1 ? WIDTH + sway : along * WIDTH + drift * 3;
        const y = side === 2 ? sway : side === 3 ? HEIGHT + sway : along * HEIGHT + drift * 2;
        ctx.globalAlpha = strength * (0.7 + 0.3 * Math.sin(time * 0.5 + phase));
        ctx.drawImage(blob, x - size / 2, y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
      ctx.imageSmoothingEnabled = false;
    },
  };
}
