import { TILE } from '../sim/config';
import type { World, ZoneName } from '../sim/types';
import { zoneAt } from '../sim/world';
import { KINDS, type DecoKind, type Surface } from './deco-sprites';
import { hash } from './hash';
import { edgeOffset } from './terrain-edges';

export interface Placement {
  kind: DecoKind;
  variant: number;
  flip: boolean;
  zone: ZoneName;
  /** Top-left corner in world pixels. */
  x: number;
  y: number;
  w: number;
  h: number;
  phase: number;
}

export interface Decoration {
  /** Everything baked into the terrain, sorted by y. */
  baked: Placement[];
  /** Drawn every frame; sorted by y. */
  swaying: Placement[];
  /** Pieces that light their surroundings; sorted by y. */
  glowing: Placement[];
}

/** Chance that an exposed face carries a piece, per face. */
const CHANCE: Record<Surface, number> = { top: 0.4, side: 0.2, under: 0.25 };
/** The lair has few faces, so its pieces are denser. */
const LAIR_BONUS = 0.12;
const MAX_HEIGHT = 16;

const catalogue = new Map<string, { list: DecoKind[]; total: number }>();

function kindsFor(zone: ZoneName, surface: Surface) {
  const key = `${zone}/${surface}`;
  let entry = catalogue.get(key);
  if (!entry) {
    const list = KINDS.filter((k) => k.surface === surface && k.zones.includes(zone));
    entry = { list, total: list.reduce((sum, k) => sum + k.weight, 0) };
    catalogue.set(key, entry);
  }
  return entry;
}

function reserve(world: World): Uint8Array {
  const grid = new Uint8Array(world.width * world.height);
  const mark = (x: number, y: number, rx: number, ry: number) => {
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    for (let j = ty - ry; j <= ty + ry; j++)
      for (let i = tx - rx; i <= tx + rx; i++)
        if (i >= 0 && j >= 0 && i < world.width && j < world.height) grid[j * world.width + i] = 1;
  };
  for (const pocket of world.airPockets) mark(pocket.pos.x, pocket.pos.y, 1, 1);
  for (const spawn of world.nodeSpawns) mark(spawn.pos.x, spawn.pos.y, 1, 1);
  for (const plant of world.plants) mark(plant.pos.x, plant.pos.y - TILE / 2, 0, 1);
  mark(world.lair.pearl.x, world.lair.pearl.y, 3, 2);
  mark(world.lair.cage.x, world.lair.cage.y, 3, 2);
  return grid;
}

const byY = (a: Placement, b: Placement) => a.y - b.y || a.x - b.x;

/** Deterministic from the tile layout alone; never touches collisions. */
export function placeDecoration(world: World): Decoration {
  const taken = reserve(world);
  const placed: Placement[] = [];
  const solid = (tx: number, ty: number) => world.tiles[ty * world.width + tx] === 1;

  const tryFace = (tx: number, ty: number, face: number, cx: number, cy: number) => {
    if (cx < 0 || cy < 0 || cx >= world.width || cy >= world.height) return;
    if (solid(cx, cy) || taken[cy * world.width + cx]) return;
    const surface: Surface = face === 0 ? 'top' : face === 1 ? 'under' : 'side';
    const zone = zoneAt(world, ty * TILE + TILE / 2);
    const chance = CHANCE[surface] + (zone === 'lair' ? LAIR_BONUS : 0);
    if (hash(tx * 8 + face, ty * 3 + 7) >= chance) return;
    const { list, total } = kindsFor(zone, surface);
    if (list.length === 0) return;
    let pick = hash(tx * 8 + face + 3, ty * 5 + 1) * total;
    let kind = list[0];
    for (const k of list) {
      kind = k;
      pick -= k.weight;
      if (pick < 0) break;
    }
    const variant = Math.floor(hash(tx + face, ty * 11 + 2) * kind.variants.length);
    const rows = kind.variants[variant];
    const w = rows[0].length;
    const h = rows.length;
    const slackX = Math.floor(hash(tx * 3 + face, ty + 17) * (TILE - w + 1));
    const slackY = Math.floor(hash(tx + face * 5, ty * 3 + 23) * (TILE - h + 1));
    let x: number;
    let y: number;
    let flip = hash(tx * 2 + face, ty * 7 + 29) < 0.5;
    if (surface === 'top') {
      x = tx * TILE + slackX;
      y = ty * TILE + edgeOffset(true, ty * TILE, x + w / 2) + 1 - h;
    } else if (surface === 'under') {
      x = tx * TILE + slackX;
      y = (ty + 1) * TILE - edgeOffset(true, (ty + 1) * TILE, x + w / 2) - 1;
    } else {
      y = ty * TILE + slackY;
      const open = face === 2 ? tx * TILE : (tx + 1) * TILE;
      const e = edgeOffset(false, open, y + h / 2);
      flip = face === 3;
      x = face === 2 ? open + e + 1 - w : open - e - 1;
    }
    taken[cy * world.width + cx] = 1;
    placed.push({ kind, variant, flip, zone, x, y, w, h, phase: hash(tx, ty + 31) * Math.PI * 2 });
  };

  for (let ty = 0; ty < world.height; ty++)
    for (let tx = 0; tx < world.width; tx++) {
      if (!solid(tx, ty)) continue;
      tryFace(tx, ty, 0, tx, ty - 1);
      tryFace(tx, ty, 1, tx, ty + 1);
      tryFace(tx, ty, 2, tx - 1, ty);
      tryFace(tx, ty, 3, tx + 1, ty);
    }

  return {
    baked: placed.filter((p) => !p.kind.sways).sort(byY),
    swaying: placed.filter((p) => p.kind.sways).sort(byY),
    glowing: placed.filter((p) => p.kind.glow).sort(byY),
  };
}

const cache = new WeakMap<World, Decoration>();

export function decorationFor(world: World): Decoration {
  let deco = cache.get(world);
  if (!deco) {
    deco = placeDecoration(world);
    cache.set(world, deco);
  }
  return deco;
}

/** Pieces of a y-sorted list overlapping the screen rectangle, found without scanning the world. */
export function inView(
  list: Placement[],
  camX: number,
  camY: number,
  width: number,
  height: number,
  limit: number,
): Placement[] {
  let lo = 0;
  let hi = list.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (list[mid].y < camY - MAX_HEIGHT) lo = mid + 1;
    else hi = mid;
  }
  const out: Placement[] = [];
  for (let i = lo; i < list.length && list[i].y < camY + height && out.length < limit; i++) {
    const p = list[i];
    if (p.y + p.h > camY && p.x + p.w > camX && p.x < camX + width) out.push(p);
  }
  return out;
}
