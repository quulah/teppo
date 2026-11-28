import { WORLD } from '../sim/config';
import type { EnemyKind, Resource } from '../sim/types';
import { PALETTE } from './palette';
import { PixGrid } from './pixgrid';
import {
  ALERT_SWAP,
  BOLT,
  HARPOON,
  INK,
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
  sharkGrid,
  squidFrames,
  teppoGrid,
  turtleGrid,
} from './sprites';

export interface Sprite {
  w: number;
  h: number;
  right: HTMLCanvasElement;
  left: HTMLCanvasElement;
}

export interface Sprites {
  diver: Sprite[];
  nodes: Record<Resource, Sprite>;
  enemies: Record<EnemyKind, { calm: Sprite[]; alert: Sprite[] }>;
  harpoon: Sprite;
  knife: Sprite;
  ink: Sprite;
  bolt: Sprite;
  salve: Sprite;
  ward: Sprite;
  teppo: { normal: Sprite; enraged: Sprite; stunned: Sprite };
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
  const turtle = turtleGrid();

  const teppo = teppoGrid();
  return {
    diver: diverFrames().map((f) => buildSprite(f)),
    nodes,
    enemies: {
      jellyfish: creature(jellyfishFrames()),
      turtle: creature([turtle]),
      shark: creature(fishFrames(sharkGrid(), 5)),
      anglerfish: creature(fishFrames(anglerGrid(), 3)),
      squid: creature(squidFrames(), SQUID_ALERT_SWAP),
    },
    harpoon: buildSprite(HARPOON),
    knife: buildSprite(KNIFE),
    ink: buildSprite(INK),
    bolt: buildSprite(BOLT),
    salve: buildSprite(SALVE),
    ward: buildSprite(WARD),
    teppo: {
      normal: buildSprite(teppo),
      enraged: buildSprite(teppo, TEPPO_SWAPS.enraged),
      stunned: buildSprite(teppo, TEPPO_SWAPS.stunned),
    },
    pocket: pocketSprite(),
    lair: { pearl: buildSprite(pearlGrid()), cage: cageFrames().map((f) => buildSprite(f)) },
  };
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
