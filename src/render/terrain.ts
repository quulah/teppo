import { TILE } from '../sim/config';
import type { World } from '../sim/types';
import { zoneBlend } from './depth';
import { hash } from './hash';
import { DECO_PALETTE, TERRAIN, WATER, mixColour } from './palette';
import { decorationFor, inView, type Placement } from './terrain-deco';
import { paintRock } from './terrain-rock';
import { HEIGHT, WIDTH, type View } from './view';

const RIDGE_WIDTH = 640;
const RIDGES = [
  { height: 70, factor: 0.18, colour: 'rgba(8, 28, 48, 0.45)', seed: 1 },
  { height: 48, factor: 0.35, colour: 'rgba(6, 20, 36, 0.6)', seed: 2 },
];

/** Water colour at a world depth, eased between the zone colours at each zone's top. */
export function waterColour(world: World, depth: number): string {
  const { from, to, t } = zoneBlend(world, depth);
  const [r, g, b] = mixColour(WATER[from], WATER[to], t);
  return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
}

function ridgeCanvas(height: number, seed: number, colour: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = RIDGE_WIDTH;
  c.height = height;
  const g = c.getContext('2d')!;
  const steps = RIDGE_WIDTH / 8;
  for (let x = 0; x < RIDGE_WIDTH; x++) {
    const u = (x / RIDGE_WIDTH) * Math.PI * 2;
    const noise = hash(Math.floor(x / 8) % steps, seed);
    const h =
      height *
      (0.45 + 0.2 * Math.sin(u * 3 + seed) + 0.1 * Math.sin(u * 7 + seed * 2) + 0.2 * noise);
    g.fillStyle = colour;
    g.fillRect(x, Math.round(height - h), 1, Math.round(h));
  }
  return c;
}

const BAND_ROWS = 32;
const MAX_SWAYING = 60;
const SWAY_BAND = 2;

const spriteCache = new Map<string, HTMLCanvasElement>();

function spriteFor(p: Placement): HTMLCanvasElement {
  const key = `${p.kind.id}/${p.variant}/${p.flip}/${p.kind.rock ? p.zone : ''}`;
  let c = spriteCache.get(key);
  if (!c) {
    const rock = TERRAIN[p.zone];
    const rockColours: Record<string, string> = p.kind.rock
      ? { '1': rock.light, '2': rock.base, '3': rock.dark }
      : {};
    const rows = p.kind.variants[p.variant].map((row) =>
      p.flip ? [...row].reverse().join('') : row,
    );
    c = document.createElement('canvas');
    c.width = p.w;
    c.height = p.h;
    const g = c.getContext('2d')!;
    rows.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        const colour = rockColours[ch] ?? DECO_PALETTE[ch];
        if (ch === '.' || !colour) return;
        g.fillStyle = colour;
        g.fillRect(x, y, 1, 1);
      }),
    );
    spriteCache.set(key, c);
  }
  return c;
}

function buildTerrain(world: World): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = world.width * TILE;
  c.height = world.height * TILE;
  const g = c.getContext('2d')!;
  for (let row0 = 0; row0 < world.height; row0 += BAND_ROWS) {
    const row1 = Math.min(world.height, row0 + BAND_ROWS);
    const band = g.createImageData(c.width, (row1 - row0) * TILE);
    paintRock(world, new Uint32Array(band.data.buffer), row0, row1);
    g.putImageData(band, 0, row0 * TILE);
  }
  for (const p of decorationFor(world).baked) g.drawImage(spriteFor(p), p.x, p.y);
  return c;
}

/** Same sine sway as the plants: the anchored end stays put, the free end moves most. */
function drawSwaying(ctx: CanvasRenderingContext2D, view: View, world: World): void {
  for (const p of inView(
    decorationFor(world).swaying,
    view.camX,
    view.camY,
    WIDTH,
    HEIGHT,
    MAX_SWAYING,
  )) {
    const sprite = spriteFor(p);
    const amplitude = p.h * 0.16;
    for (let row = 0; row < p.h; row += SWAY_BAND) {
      const along = p.kind.surface === 'under' ? row / p.h : (p.h - 1 - row) / p.h;
      const shift = Math.round(
        Math.sin(view.time * 1.3 + p.phase + along * 1.6) * amplitude * along * along,
      );
      const rows = Math.min(SWAY_BAND, p.h - row);
      ctx.drawImage(
        sprite,
        0,
        row,
        p.w,
        rows,
        p.x - view.camX + shift,
        p.y - view.camY + row,
        p.w,
        rows,
      );
    }
  }
}

export interface Terrain {
  drawBackground(ctx: CanvasRenderingContext2D, view: View, world: World): void;
  drawTerrain(ctx: CanvasRenderingContext2D, view: View, world: World): void;
}

export function createTerrain(): Terrain {
  const built = new WeakMap<World, HTMLCanvasElement>();
  const ridges = RIDGES.map((r) => ridgeCanvas(r.height, r.seed, r.colour));

  return {
    drawBackground(ctx, view, world) {
      const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      gradient.addColorStop(0, waterColour(world, view.camY));
      gradient.addColorStop(1, waterColour(world, view.camY + HEIGHT));
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      RIDGES.forEach((ridge, i) => {
        const offset = -((view.camX * ridge.factor) % RIDGE_WIDTH);
        for (let x = offset; x < WIDTH; x += RIDGE_WIDTH)
          ctx.drawImage(ridges[i], Math.round(x), HEIGHT - ridge.height);
      });
    },

    drawTerrain(ctx, view, world) {
      let canvas = built.get(world);
      if (!canvas) {
        canvas = buildTerrain(world);
        built.set(world, canvas);
      }
      ctx.drawImage(canvas, view.camX, view.camY, WIDTH, HEIGHT, 0, 0, WIDTH, HEIGHT);
      drawSwaying(ctx, view, world);
    },
  };
}
