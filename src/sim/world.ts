import { LAIR, TILE, WORLD, ZONES, ZONE_TABLES } from './config';
import { createRng, randInt } from './rng';
import type { EnemyKind, Resource, Vec, World, ZoneName } from './types';

/** Tile coordinates; anything outside the world is solid. */
export function tileSolid(world: World, tx: number, ty: number): boolean {
  if (tx < 0 || ty < 0 || tx >= world.width || ty >= world.height) return true;
  return world.tiles[ty * world.width + tx] === 1;
}

export function isSolid(world: World, x: number, y: number): boolean {
  return tileSolid(world, Math.floor(x / TILE), Math.floor(y / TILE));
}

export function zoneAt(world: World, y: number): ZoneName {
  return (world.zones.find((z) => y < z.bottom) ?? world.zones[world.zones.length - 1]).name;
}

export function zoneBounds(world: World, name: ZoneName) {
  return world.zones.find((z) => z.name === name)!;
}

/** Corner test only, so radius must stay below one tile. */
function boxHits(world: World, x: number, y: number, radius: number): boolean {
  return (
    isSolid(world, x - radius, y - radius) ||
    isSolid(world, x + radius, y - radius) ||
    isSolid(world, x - radius, y + radius) ||
    isSolid(world, x + radius, y + radius)
  );
}

/** Moves one axis at a time so a blocked body still slides along the wall. */
export function moveBody(world: World, pos: Vec, radius: number, dx: number, dy: number): void {
  if (!boxHits(world, pos.x + dx, pos.y, radius)) pos.x += dx;
  if (!boxHits(world, pos.x, pos.y + dy, radius)) pos.y += dy;
}

export function lineOfSight(world: World, a: Vec, b: Vec): boolean {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (TILE / 2));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (isSolid(world, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return false;
  }
  return true;
}

/** Flood fill over free tiles; 1 marks a tile reachable from `from`. */
export function reachable(world: World, from: Vec): Uint8Array {
  const seen = new Uint8Array(world.width * world.height);
  const stack = [[Math.floor(from.x / TILE), Math.floor(from.y / TILE)]];
  while (stack.length > 0) {
    const [tx, ty] = stack.pop()!;
    if (tileSolid(world, tx, ty) || seen[ty * world.width + tx]) continue;
    seen[ty * world.width + tx] = 1;
    stack.push([tx + 1, ty], [tx - 1, ty], [tx, ty + 1], [tx, ty - 1]);
  }
  return seen;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function generateWorld(seed: number): World {
  const rng = createRng(seed);
  const w = WORLD.widthTiles;
  const h = WORLD.heightTiles;
  const tiles = new Uint8Array(w * h);
  const lairRow = Math.floor(ZONES[ZONES.length - 1].top / TILE);
  const fill = (x0: number, x1: number, y: number) => tiles.fill(1, y * w + x0, y * w + x1);

  let left = WORLD.wallMin + 1;
  let right = WORLD.wallMin + 1;
  let centre = w / 2;
  const centres: number[] = [];
  for (let y = 0; y < lairRow; y++) {
    if (rng() < WORLD.wallWander)
      left = clamp(left + (rng() < 0.5 ? -1 : 1), WORLD.wallMin, WORLD.wallMax);
    if (rng() < WORLD.wallWander)
      right = clamp(right + (rng() < 0.5 ? -1 : 1), WORLD.wallMin, WORLD.wallMax);
    fill(0, left, y);
    fill(w - right, w, y);
    if (rng() < WORLD.ledgeChance) {
      const length = randInt(rng, WORLD.ledgeLengthMin, WORLD.ledgeLengthMax);
      if (rng() < 0.5) fill(left, left + length, y);
      else fill(w - right - length, w - right, y);
    }
    centre = clamp(
      centre + (rng() * 2 - 1) * WORLD.channelWander,
      WORLD.channelMargin,
      w - WORLD.channelMargin,
    );
    centres.push(centre);
  }
  for (let y = 0; y < lairRow; y++) {
    const x0 = Math.round(centres[y] - WORLD.channelWidth / 2);
    tiles.fill(0, y * w + x0, y * w + x0 + WORLD.channelWidth);
  }
  for (let y = lairRow; y < h; y++) {
    tiles[y * w] = 1;
    tiles[y * w + w - 1] = 1;
  }
  fill(0, w, h - 1);

  const world: World = {
    width: w,
    height: h,
    tiles,
    zones: ZONES,
    start: { x: centres[1] * TILE, y: WORLD.startDepth },
    airPockets: [],
    plants: [],
    nodeSpawns: [],
    enemySpawns: [],
    lair: {
      pearl: { x: (w * TILE - LAIR.separation) / 2, y: (h - 1.5) * TILE },
      cage: { x: (w * TILE + LAIR.separation) / 2, y: (h - 1.5) * TILE },
    },
  };

  // Everything is placed on reachable free tiles that touch terrain.
  const seen = reachable(world, world.start);
  const free: { tx: number; ty: number }[] = [];
  for (let ty = 0; ty < h; ty++)
    for (let tx = 0; tx < w; tx++) {
      const touchesTerrain =
        tileSolid(world, tx + 1, ty) ||
        tileSolid(world, tx - 1, ty) ||
        tileSolid(world, tx, ty + 1) ||
        tileSolid(world, tx, ty - 1);
      if (seen[ty * w + tx] && touchesTerrain) free.push({ tx, ty });
    }
  for (let i = free.length - 1; i > 0; i--) {
    const j = randInt(rng, 0, i);
    [free[i], free[j]] = [free[j], free[i]];
  }
  const centreY = (ty: number) => ty * TILE + TILE / 2;
  const take = (index: number): Vec => {
    const [{ tx, ty }] = free.splice(index, 1);
    return { x: tx * TILE + TILE / 2, y: centreY(ty) };
  };

  for (let depth = WORLD.airPocketSpacing / 2; depth < h * TILE; depth += WORLD.airPocketSpacing) {
    let best = 0;
    free.forEach((t, i) => {
      if (Math.abs(centreY(t.ty) - depth) < Math.abs(centreY(free[best].ty) - depth)) best = i;
    });
    world.airPockets.push({ pos: take(best), radius: WORLD.airPocketRadius });
  }

  for (const zone of ZONES) {
    const table = ZONE_TABLES[zone.name];
    const inZone = (t: { ty: number }) => zoneAt(world, centreY(t.ty)) === zone.name;
    const place = (count: number, accept: (t: { tx: number; ty: number }) => boolean) => {
      const placed: Vec[] = [];
      for (let n = 0; n < count; n++) {
        const index = free.findIndex((t) => inZone(t) && accept(t));
        if (index < 0) break;
        placed.push(take(index));
      }
      return placed;
    };

    for (const pos of place(table.plants, (t) => tileSolid(world, t.tx, t.ty + 1)))
      world.plants.push({
        pos: { x: pos.x, y: pos.y + TILE / 2 },
        zone: zone.name,
        height: randInt(rng, WORLD.plantHeightMin, WORLD.plantHeightMax),
      });
    for (const [kind, count] of Object.entries(table.nodes) as [Resource, number][])
      for (const pos of place(count, () => true)) world.nodeSpawns.push({ kind, pos });
    for (const [kind, count] of Object.entries(table.enemies) as [EnemyKind, number][])
      for (const pos of place(
        Math.max(1, Math.ceil(count * WORLD.enemyDensity)),
        (t) => centreY(t.ty) > WORLD.safeDepth,
      ))
        world.enemySpawns.push({ kind, pos });
  }

  return world;
}
