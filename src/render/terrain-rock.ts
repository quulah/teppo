import { TILE } from '../sim/config';
import type { World, ZoneName } from '../sim/types';
import { zoneAt } from '../sim/world';
import { hash } from './hash';
import { TERRAIN, TERRAIN_DETAIL, mixColour, rgb } from './palette';
import { edgeOffset, noise1, noise2 } from './terrain-edges';

/** Little-endian ABGR, as an ImageData buffer viewed through a Uint32Array. */
function pack(rgbValues: number[]): number {
  const [r, g, b] = rgbValues.map(Math.round);
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
}

const hex = (h: string) => pack(rgb(h));

interface Tones {
  base: number;
  light: number;
  dark: number;
  mid: number;
  deep: number;
  a: number;
  b: number;
  c: number;
}

function tones(zone: ZoneName): Tones {
  const t = TERRAIN[zone];
  const d = TERRAIN_DETAIL[zone];
  return {
    base: hex(t.base),
    light: hex(t.light),
    dark: hex(t.dark),
    mid: pack(mixColour(t.base, t.light, 0.45)),
    deep: pack(mixColour(t.base, t.dark, 0.6)),
    a: hex(d.a),
    b: hex(d.b),
    c: hex(d.c),
  };
}

const TONES: Record<ZoneName, Tones> = {
  shallows: tones('shallows'),
  kelp: tones('kelp'),
  abyss: tones('abyss'),
  lair: tones('lair'),
};

function crack(wx: number, wy: number, chance: number): boolean {
  const cx = Math.floor(wx / 12);
  const cy = Math.floor(wy / 12);
  if (hash(cx, cy + 99) >= chance) return false;
  const u = wx - cx * 12;
  const v = wy - cy * 12;
  return (u - v === 0 || u - v === 1) && u > 2 && u < 10;
}

function speckle(wx: number, wy: number, t: Tones): number {
  const h = hash(wx * 3 + 1, wy);
  return h < 0.012 ? t.light : h > 0.985 ? t.dark : 0;
}

/** The rock's own pattern at a world pixel; each zone has its own. */
function interior(zone: ZoneName, wx: number, wy: number): number {
  const t = TONES[zone];
  let c = t.base;
  switch (zone) {
    case 'shallows': {
      const y = wy + noise1(wx, 20, 5) * 5;
      const band = Math.floor(y / 6);
      const h = hash(band, 11);
      c = h < 0.33 ? t.base : h < 0.66 ? t.a : t.b;
      if (Math.floor(y) % 6 === 0 && hash(band, 12) < 0.7) c = t.deep;
      if (crack(wx, wy, 0.1)) c = t.dark;
      break;
    }
    case 'kelp': {
      if (noise2(wx, wy, 9, 21) > 0.52) c = t.mid;
      const m = noise2(wx, wy, 14, 33);
      if (m > 0.64 || (m > 0.6 && ((wx + wy) & 1) === 0)) c = hash(wx, wy) < 0.18 ? t.b : t.a;
      else if (crack(wx, wy, 0.07)) c = t.dark;
      break;
    }
    case 'abyss': {
      const shifted = wx + Math.floor(hash(Math.floor(wy / 96), 5) * 7);
      const col = Math.floor(shifted / 7);
      const u = shifted - col * 7;
      if (hash(col, 3) < 0.4) c = t.a;
      if (u === 0) c = t.b;
      else if (u === 1 && hash(col, wy >> 2) < 0.5) c = t.mid;
      if (wy % 32 === 0 && hash(col, wy >> 5) < 0.35) c = t.b;
      if (crack(wx, wy, 0.06)) c = t.b;
      break;
    }
    case 'lair': {
      const row = Math.floor(wy / 8);
      const shifted = wx + (row & 1) * 8;
      const block = hash(Math.floor(shifted / 16), row);
      const u = shifted % 16;
      const v = wy % 8;
      c = block < 0.25 ? t.a : block > 0.8 ? t.b : t.base;
      if (v === 0 || u === 0) c = t.deep;
      else if (v === 1 || u === 1) c = t.mid;
      if (crack(wx, wy, 0.08)) c = t.dark;
      break;
    }
  }
  return speckle(wx, wy, t) || c;
}

type Side = 0 | 1 | 2 | 3;

/** Rim shading by which face is nearest and how deep into the rock the pixel sits; 0 keeps the interior. */
function rim(side: Side, d: number, wx: number, wy: number, t: Tones): number {
  const dither = ((wx + wy) & 1) === 0;
  switch (side) {
    case 0:
      return d <= 1 || (d === 2 && dither) ? t.light : 0;
    case 1:
      return d <= 1 || (d === 2 && dither) ? t.dark : 0;
    case 2:
      return d === 0 || (d === 1 && dither) ? t.light : 0;
    case 3:
      return d === 0 || (d === 1 && dither) ? t.dark : 0;
  }
}

const inBounds = (w: World, tx: number, ty: number) =>
  tx >= 0 && ty >= 0 && tx < w.width && ty < w.height;
const rockAt = (w: World, tx: number, ty: number) =>
  inBounds(w, tx, ty) && w.tiles[ty * w.width + tx] === 1;
const waterAt = (w: World, tx: number, ty: number) =>
  inBounds(w, tx, ty) && w.tiles[ty * w.width + tx] === 0;

/** Paints tile rows [row0, row1) into `out`, a (width * TILE) by ((row1 - row0) * TILE) ABGR buffer. */
export function paintRock(world: World, out: Uint32Array, row0: number, row1: number): void {
  const stride = world.width * TILE;
  out.fill(0, 0, (row1 - row0) * TILE * stride);
  for (let ty = row0; ty < row1; ty++)
    for (let tx = 0; tx < world.width; tx++) {
      const zone = zoneAt(world, ty * TILE + TILE / 2);
      const t = TONES[zone];
      const solid = rockAt(world, tx, ty);
      const x0 = tx * TILE;
      const y0 = ty * TILE;
      const put = (px: number, py: number, colour: number) => {
        out[(y0 - row0 * TILE + py) * stride + x0 + px] = colour;
      };

      if (solid) {
        const oT = waterAt(world, tx, ty - 1);
        const oB = waterAt(world, tx, ty + 1);
        const oL = waterAt(world, tx - 1, ty);
        const oR = waterAt(world, tx + 1, ty);
        for (let py = 0; py < TILE; py++)
          for (let px = 0; px < TILE; px++) {
            const wx = x0 + px;
            const wy = y0 + py;
            let best = 99;
            let side: Side = 0;
            const consider = (d: number, s: Side) => {
              if (d < best) {
                best = d;
                side = s;
              }
            };
            if (oT) consider(py - edgeOffset(true, y0, wx), 0);
            if (oB) consider(TILE - 1 - py - edgeOffset(true, y0 + TILE, wx), 1);
            if (oL) consider(px - edgeOffset(false, x0, wy), 2);
            if (oR) consider(TILE - 1 - px - edgeOffset(false, x0 + TILE, wy), 3);
            if (best < 0) continue;
            if (best === 0 && hash(wx, wy * 3 + 1) < 0.1) continue;
            if ((oT && oL && px + py < 2) || (oT && oR && TILE - 1 - px + py < 2)) continue;
            if ((oB && oL && px + TILE - 1 - py < 2) || (oB && oR && 2 * TILE - 2 - px - py < 2))
              continue;
            put(px, py, rim(side, best, wx, wy, t) || interior(zone, wx, wy));
          }
        continue;
      }

      const rT = rockAt(world, tx, ty - 1);
      const rB = rockAt(world, tx, ty + 1);
      const rL = rockAt(world, tx - 1, ty);
      const rR = rockAt(world, tx + 1, ty);
      if (!rT && !rB && !rL && !rR) continue;
      for (let py = 0; py < TILE; py++)
        for (let px = 0; px < TILE; px++) {
          const wx = x0 + px;
          const wy = y0 + py;
          let best = 99;
          let side: Side = 0;
          let crumb = false;
          const consider = (grow: number, k: number, s: Side) => {
            if (grow > 0 && k < grow && grow - 1 - k < best) {
              best = grow - 1 - k;
              side = s;
            } else if (k === Math.max(grow, 0) && hash(wx * 5 + 3, wy) < 0.07) crumb = true;
          };
          if (rT) consider(-edgeOffset(true, y0, wx), py, 1);
          if (rB) consider(-edgeOffset(true, y0 + TILE, wx), TILE - 1 - py, 0);
          if (rL) consider(-edgeOffset(false, x0, wy), px, 3);
          if (rR) consider(-edgeOffset(false, x0 + TILE, wy), TILE - 1 - px, 2);
          if (best < 99) put(px, py, rim(side, best, wx, wy, t) || interior(zone, wx, wy));
          else if (crumb) put(px, py, t.dark);
        }
    }
}
