import { WORLD } from '../sim/config';
import type { EnemyKind, Resource } from '../sim/types';
import { PALETTE } from './palette';
import { PixGrid } from './pixgrid';
import { pickStep, rotatedVariants } from './rotate';
import {
  ALERT_SWAP,
  BOLT,
  HARPOON,
  KNIFE,
  NODES,
  SALVE,
  SQUID_ALERT_SWAP,
  TEPPO_SWAPS,
  WARD,
  anglerGrid,
  cageFrames,
  diverFrames,
  fishFrames,
  jellyfishFrames,
  pearlGrid,
  sharkFrames,
  spearGrid,
  squidFrames,
  teppoGrid,
  teppoSpearGrid,
  TURTLE_ALERT_SWAP,
  turtleFrames,
} from './sprites';

export const DIVER_STEPS = 24;
export const SQUID_STEPS = 16;
export const SHARK_STEPS = 24;
export const SPEAR_STEPS = 16;
export const TEPPO_STEPS = 24;
export const TURTLE_STEPS = 24;

/** Every animation frame pre-rotated to `steps` evenly spaced clockwise angles from 0 (facing right). */
export interface Rotated {
  steps: number;
  frames: Sprite[][];
}

type Rotating = 'shark' | 'squid' | 'turtle';

export interface Sprite {
  w: number;
  h: number;
  right: HTMLCanvasElement;
  left: HTMLCanvasElement;
}

export interface Sprites {
  diver: Rotated;
  nodes: Record<Resource, Sprite>;
  enemies: Record<Exclude<EnemyKind, Rotating>, { calm: Sprite[]; alert: Sprite[] }>;
  rotating: Record<Rotating, { calm: Rotated; alert: Rotated }>;
  /** HUD icon; flight uses `spear`. */
  harpoon: Sprite;
  spear: Rotated;
  teppoSpear: { normal: Rotated; enraged: Rotated };
  knife: Sprite;
  bolt: Sprite;
  salve: Sprite;
  ward: Sprite;
  teppo: { normal: Rotated; enraged: Rotated; stunned: Rotated };
  pocket: HTMLCanvasElement;
  lair: { pearl: Sprite; cage: Sprite[] };
}

function canvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function buildSprite(rows: string[], swap: Record<string, string> = {}): Sprite {
  const w = rows[0].length;
  const h = rows.length;
  const right = canvas(w, h);
  const left = canvas(w, h);
  const r = right.getContext('2d')!;
  const l = left.getContext('2d')!;
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === '.') return;
      const colour = PALETTE[swap[ch] ?? ch];
      r.fillStyle = colour;
      r.fillRect(x, y, 1, 1);
      l.fillStyle = colour;
      l.fillRect(w - 1 - x, y, 1, 1);
    }),
  );
  return { w, h, right, left };
}

export function buildRotated(
  frames: string[][],
  steps: number,
  swap: Record<string, string> = {},
  outline = true,
): Rotated {
  return {
    steps,
    frames: frames.map((rows) =>
      rotatedVariants(rows, steps, outline).map((v) => buildSprite(v, swap)),
    ),
  };
}

function pocketSprite(): HTMLCanvasElement {
  const size = WORLD.airPocketRadius * 2 + 2;
  const g = new PixGrid(size, size);
  const c = size / 2;
  g.ellipse(c, c, c, c, 'a');
  g.ellipse(c, c, c - 1, c - 1, '.');
  g.set(Math.round(c * 0.6), Math.round(c * 0.6), 'w');
  g.set(Math.round(c * 0.6) + 1, Math.round(c * 0.6), 'w');
  return buildSprite(g.rows()).right;
}

export function buildSprites(): Sprites {
  const nodes = {} as Record<Resource, Sprite>;
  for (const kind of Object.keys(NODES) as Resource[]) nodes[kind] = buildSprite(NODES[kind]);

  const creature = (frames: string[][], alert: Record<string, string> = ALERT_SWAP) => ({
    calm: frames.map((f) => buildSprite(f)),
    alert: frames.map((f) => buildSprite(f, alert)),
  });

  const teppo = teppoGrid();
  return {
    diver: buildRotated(diverFrames(), DIVER_STEPS),
    nodes,
    enemies: {
      jellyfish: creature(jellyfishFrames()),
      anglerfish: creature(fishFrames(anglerGrid(), 3)),
    },
    rotating: {
      shark: {
        calm: buildRotated(sharkFrames(), SHARK_STEPS),
        alert: buildRotated(sharkFrames(), SHARK_STEPS, ALERT_SWAP),
      },
      turtle: {
        calm: buildRotated(turtleFrames(false), TURTLE_STEPS),
        alert: buildRotated(turtleFrames(true), TURTLE_STEPS, TURTLE_ALERT_SWAP),
      },
      squid: {
        calm: buildRotated(squidFrames(), SQUID_STEPS),
        alert: buildRotated(squidFrames(), SQUID_STEPS, SQUID_ALERT_SWAP),
      },
    },
    harpoon: buildSprite(HARPOON),
    spear: buildRotated([spearGrid()], SPEAR_STEPS),
    teppoSpear: {
      normal: buildRotated([teppoSpearGrid()], SPEAR_STEPS),
      enraged: buildRotated([teppoSpearGrid()], SPEAR_STEPS, { c: 'm', C: 'M' }),
    },
    knife: buildSprite(KNIFE),
    bolt: buildSprite(BOLT),
    salve: buildSprite(SALVE),
    ward: buildSprite(WARD),
    teppo: {
      normal: buildRotated([teppo], TEPPO_STEPS, {}, false),
      enraged: buildRotated([teppo], TEPPO_STEPS, TEPPO_SWAPS.enraged, false),
      stunned: buildRotated([teppo], TEPPO_STEPS, TEPPO_SWAPS.stunned, false),
    },
    pocket: pocketSprite(),
    lair: { pearl: buildSprite(pearlGrid()), cage: cageFrames().map((f) => buildSprite(f)) },
  };
}

/** Draws the nearest pre-rotated step of `angle`; `facing` mirrors the finished variant. */
export function drawRotated(
  ctx: CanvasRenderingContext2D,
  rotated: Rotated,
  frame: number,
  angle: number,
  x: number,
  y: number,
  facing = 1,
): void {
  const variants = rotated.frames[frame % rotated.frames.length];
  drawSprite(ctx, variants[pickStep(angle, rotated.steps)], x, y, facing);
}

export function drawSprite(
  ctx: CanvasRenderingContext2D,
  sprite: Sprite,
  x: number,
  y: number,
  facing: number,
): void {
  ctx.drawImage(
    facing < 0 ? sprite.left : sprite.right,
    Math.round(x - sprite.w / 2),
    Math.round(y - sprite.h / 2),
  );
}
