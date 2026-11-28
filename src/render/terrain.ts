import { TILE } from '../sim/config';
import type { World } from '../sim/types';
import { zoneAt, tileSolid } from '../sim/world';
import { zoneBlend } from './depth';
import { hash } from './hash';
import { TERRAIN, WATER, mixColour } from './palette';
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

function buildTerrain(world: World): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = world.width * TILE;
  c.height = world.height * TILE;
  const g = c.getContext('2d')!;
  for (let ty = 0; ty < world.height; ty++)
    for (let tx = 0; tx < world.width; tx++) {
      if (!tileSolid(world, tx, ty)) continue;
      const colours = TERRAIN[zoneAt(world, ty * TILE + TILE / 2)];
      const x = tx * TILE;
      const y = ty * TILE;
      g.fillStyle = colours.base;
      g.fillRect(x, y, TILE, TILE);
      for (let n = 0; n < 5; n++) {
        const h = hash(tx * 31 + n, ty);
        g.fillStyle = h < 0.5 ? colours.light : colours.dark;
        g.fillRect(
          x + Math.floor(hash(tx, ty * 7 + n) * (TILE - 1)),
          y + Math.floor(h * (TILE - 1)),
          1,
          1,
        );
      }
      const open = (dx: number, dy: number) =>
        tx + dx >= 0 && ty + dy >= 0 && tx + dx < world.width && ty + dy < world.height
          ? !tileSolid(world, tx + dx, ty + dy)
          : false;
      g.fillStyle = colours.light;
      if (open(0, -1)) g.fillRect(x, y, TILE, 2);
      if (open(-1, 0)) g.fillRect(x, y, 1, TILE);
      g.fillStyle = colours.dark;
      if (open(0, 1)) g.fillRect(x, y + TILE - 2, TILE, 2);
      if (open(1, 0)) g.fillRect(x + TILE - 1, y, 1, TILE);
    }
  return c;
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
    },
  };
}
