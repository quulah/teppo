import type { Vec } from '../sim/types';
import { hash } from './hash';
import { mixColour } from './palette';

const SPACING = 2;
const BASE = '#7a4a22';
const BASE_FRAYED = '#d4c49c';
const HIGHLIGHT = '#c27b3a';
const HIGHLIGHT_FRAYED = '#f2ead0';
const CUT = '#10141f';
/** Points from the diver's end of the rope to the nick. */
const NICK_FROM_END = 6;
/** Seconds before the reel when the tow starts tightening. */
const TIGHTEN_SECONDS = 0.8;

export interface RopeShape {
  /** Downward droop at the middle, px. */
  sag: number;
  /** Sideways swing amplitude, px. */
  wobble: number;
  /** Swing speed, rad/s. */
  speed: number;
}

/** Points from `a` to `b` about every 2 px; the endpoints are exactly `a` and `b`. */
export function ropePoints(a: Vec, b: Vec, shape: RopeShape, time: number): Vec[] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  const count = Math.max(1, Math.round(length / SPACING));
  const px = length ? -dy / length : 0;
  const py = length ? dx / length : 0;
  const points: Vec[] = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const swing = shape.wobble * Math.sin(t * Math.PI) * Math.sin(time * shape.speed + t * 7);
    points.push({
      x: a.x + dx * t + px * swing,
      y: a.y + dy * t + py * swing + shape.sag * 4 * t * (1 - t),
    });
  }
  points[0] = { x: a.x, y: a.y };
  points[count] = { x: b.x, y: b.y };
  return points;
}

/** How tight an attached rope is, 0 (slack tow) to 1 (reeling): the tow tightens over its last moments. */
export function ropeTension(phase: 'tow' | 'reel', timer: number): number {
  if (phase === 'reel') return 1;
  return 0.6 * Math.max(0, Math.min(1, 1 - timer / TIGHTEN_SECONDS));
}

export function ropeShape(tension: number): RopeShape {
  return {
    sag: 6 * (1 - tension) ** 2,
    wobble: 2.5 - 1.8 * tension,
    speed: 4 + 20 * tension,
  };
}

/** Share of the rope's strength already cut through, 0..1. */
export function frayFraction(hacks: number, total: number): number {
  return Math.max(0, Math.min(1, hacks / total));
}

/** Opacity of the spear's aim line: it builds through the windup and flickers faster as the throw nears. */
export function aimAlpha(left: number, windup: number, time: number): number {
  const progress = Math.max(0, Math.min(1, 1 - left / windup));
  const flicker = 0.75 + 0.25 * Math.sin(time * (30 + 110 * progress));
  return (0.6 + 0.4 * progress) * flicker;
}

function mix(a: string, b: string, t: number): string {
  const [r, g, bl] = mixColour(a, b, t);
  return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(bl)})`;
}

/** Draws `points` as pixel rope; `fray` thins and pales it and adds loose fibres and a nick near the last point. */
export function drawRope(
  ctx: CanvasRenderingContext2D,
  points: Vec[],
  camX: number,
  camY: number,
  fray: number,
  glint = false,
  withNick = fray > 0,
): void {
  const base = mix(BASE, BASE_FRAYED, fray);
  const light = mix(glint ? '#ffe9b0' : HIGHLIGHT, HIGHLIGHT_FRAYED, fray);
  const thick = fray < 0.5 ? 2 : 1;
  const last = points.length - 1;
  const nick = withNick ? last - NICK_FROM_END : -1;
  points.forEach((p, i) => {
    const x = Math.round(p.x - camX);
    const y = Math.round(p.y - camY);
    ctx.fillStyle = i % 6 < 2 ? light : base;
    ctx.fillRect(x, y, thick, thick);
    if (i > 0 && i < last && hash(i, 3) < fray * 0.35) {
      const side = hash(i, 4) < 0.5 ? -1 : 1;
      ctx.fillStyle = HIGHLIGHT_FRAYED;
      ctx.fillRect(x, y + side * (thick + 1), 1, 1);
    }
  });
  if (nick > 0) {
    const p = points[nick];
    const reach = 1 + Math.round(fray * 2);
    const x = Math.round(p.x - camX);
    const y = Math.round(p.y - camY);
    ctx.fillStyle = CUT;
    ctx.fillRect(x - 1, y - reach, 1, reach * 2 + thick);
    ctx.fillStyle = HIGHLIGHT_FRAYED;
    ctx.fillRect(x + 1, y - reach, 1, 1);
    ctx.fillRect(x, y + reach + thick - 1, 1, 1);
  }
}
