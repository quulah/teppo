import { TILE } from '../sim/config';
import type { GameState, ZoneName } from '../sim/types';
import { isSolid, zoneAt } from '../sim/world';
import { buildSprite, type Sprite } from './atlas';
import {
  BIG_FISH,
  FISH_SWAPS,
  GHOST_SIZE,
  GHOST_SWAP,
  bigSpeciesCount,
  ghostFrames,
  smallFishFrames,
  tiltIndex,
  tiltedFrames,
} from './fish-sprites';
import { hash } from './hash';
import { clamp, easeAngle } from './rotate';
import { HEIGHT, WIDTH, type View } from './view';

export const CHUNK = 480;
export const MAX_FISH = 140;
const SCARE_RANGE = 48;
const SCATTER_SECONDS = 1.5;
const SCHOOL_SPEED = 24;
const BIG_SPEED = 8;
const SCARED_BOOST = 2.2;
const ROTATE = (70 * Math.PI) / 180;
const MAX_PITCH = (25 * Math.PI) / 180;
const PITCH_RATE = 3;
/** Tail positions, out and back: left, level, right, level. */
const WAG_CYCLE = [0, 1, 2, 1];

export interface Fish {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface Group {
  chunk: number;
  zone: ZoneName;
  species: number;
  big: boolean;
  fish: Fish[];
  /** Wander target and seconds until a new one is picked. */
  tx: number;
  ty: number;
  retarget: number;
  /** Seconds left of not regrouping after a scare. */
  scatter: number;
  speed: number;
  /** Distance probed ahead for rock. */
  look: number;
  rng: () => number;
}

type Solid = (x: number, y: number) => boolean;

function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

export function chunkSeed(seed: number, chunk: number): number {
  return Math.floor(hash(seed, chunk) * 2 ** 32);
}

/** Inclusive chunk indices to keep alive for a camera top at `camY`: one screen beyond the view each way. */
export function activeChunks(camY: number, chunks: number): [number, number] {
  const first = Math.max(0, Math.floor((camY - HEIGHT) / CHUNK));
  const last = Math.min(chunks - 1, Math.floor((camY + 2 * HEIGHT) / CHUNK));
  return [first, last];
}

const roomy = (solid: Solid, x: number, y: number, r: number) =>
  !solid(x, y) && !solid(x - r, y) && !solid(x + r, y) && !solid(x, y - r) && !solid(x, y + r);

/** Fish a chunk holds: deterministic in the seed and chunk index, always in open water, none in the lair. */
export function spawnChunk(
  seed: number,
  chunk: number,
  width: number,
  zoneOf: (y: number) => ZoneName,
  solid: Solid,
  budget: number,
): Group[] {
  const rng = mulberry32(chunkSeed(seed, chunk));
  const groups: Group[] = [];
  const schools = 1 + (rng() < 0.35 ? 1 : 0);
  const bigs = 1 + (rng() < 0.4 ? 1 : 0);
  let left = budget;

  for (let n = 0; n < schools + bigs; n++) {
    const big = n >= schools;
    const count = big ? 1 : 8 + Math.floor(rng() * 17);
    const margin = big ? 40 : 24;
    let x = 0;
    let y = 0;
    let found = false;
    for (let tries = 0; tries < 24 && !found; tries++) {
      x = margin + rng() * (width - 2 * margin);
      y = chunk * CHUNK + rng() * CHUNK;
      found = roomy(solid, x, y, big ? 20 : 12);
    }
    const zone = zoneOf(y);
    const pick = rng();
    if (!found || zone === 'lair' || count > left) continue;

    const group: Group = {
      chunk,
      zone,
      species: Math.floor(pick * (big ? bigSpeciesCount(zone) : FISH_SWAPS[zone].length)),
      big,
      fish: [],
      tx: x,
      ty: y,
      retarget: 0,
      scatter: 0,
      speed: big ? BIG_SPEED : SCHOOL_SPEED,
      look: big ? 22 : 11,
      rng,
    };
    for (let i = 0; i < count; i++) {
      const angle = rng() * Math.PI * 2;
      const heading = rng() * Math.PI * 2;
      const reach = big ? 0 : rng() * 16;
      const fx = x + Math.cos(angle) * reach;
      const fy = y + Math.sin(angle) * reach;
      if (solid(fx, fy)) continue;
      group.fish.push({
        x: fx,
        y: fy,
        vx: Math.cos(heading) * group.speed,
        vy: Math.sin(heading) * group.speed,
      });
    }
    if (group.fish.length < (big ? 1 : 3)) continue;
    left -= group.fish.length;
    groups.push(group);
  }
  return groups;
}

/** Advances one group by `dt`: flocking, wandering, fleeing `diver` and turning away from rock. */
export function stepGroup(
  g: Group,
  dt: number,
  diver: { x: number; y: number } | null,
  solid: Solid,
): void {
  const fish = g.fish;
  const n = fish.length;
  let cx = 0;
  let cy = 0;
  let avx = 0;
  let avy = 0;
  for (const f of fish) {
    cx += f.x;
    cy += f.y;
    avx += f.vx;
    avy += f.vy;
  }
  cx /= n;
  cy /= n;
  avx /= n;
  avy /= n;

  g.scatter = Math.max(0, g.scatter - dt);
  g.retarget -= dt;
  if (g.retarget <= 0 || Math.hypot(g.tx - cx, g.ty - cy) < 12) {
    g.retarget = 4 + g.rng() * 4;
    for (let tries = 0; tries < 4; tries++) {
      const angle = g.rng() * Math.PI * 2;
      const reach = (g.big ? 80 : 40) + g.rng() * (g.big ? 120 : 70);
      const tx = cx + Math.cos(angle) * reach;
      const ty = cy + Math.sin(angle) * reach;
      if (!solid(tx, ty)) {
        g.tx = tx;
        g.ty = ty;
        break;
      }
    }
  }

  const gather = g.scatter > 0 ? 0 : 1;
  for (let i = 0; i < n; i++) {
    const f = fish[i];
    let ax = 0;
    let ay = 0;

    const wx = g.tx - f.x;
    const wy = g.ty - f.y;
    const wd = Math.hypot(wx, wy) || 1;
    ax += (wx / wd) * 18;
    ay += (wy / wd) * 18;

    if (!g.big) {
      const dx = cx - f.x;
      const dy = cy - f.y;
      const d = Math.hypot(dx, dy) || 1;
      const pull = Math.min(1, d / 30) * 40 * gather;
      ax += (dx / d) * pull + (avx - f.vx) * 1.5;
      ay += (dy / d) * pull + (avy - f.vy) * 1.5;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const sx = f.x - fish[j].x;
        const sy = f.y - fish[j].y;
        const sd = Math.hypot(sx, sy);
        if (sd < 7 && sd > 0) {
          ax += (sx / sd) * (7 - sd) * 12;
          ay += (sy / sd) * (7 - sd) * 12;
        }
      }
    }

    let scared = false;
    if (diver && !g.big) {
      const dx = f.x - diver.x;
      const dy = f.y - diver.y;
      const d = Math.hypot(dx, dy);
      if (d < SCARE_RANGE) {
        const away = d || 1;
        ax += (dx / away) * 260;
        ay += (dy / away) * 260;
        scared = true;
        g.scatter = SCATTER_SECONDS;
      }
    }

    f.vx += ax * dt;
    f.vy += ay * dt;
    const top = g.speed * (scared || g.scatter > 0 ? SCARED_BOOST : 1);
    const bottom = g.speed * 0.4;
    const speed = Math.hypot(f.vx, f.vy);
    if (speed > top) {
      f.vx *= top / speed;
      f.vy *= top / speed;
    } else if (speed < bottom) {
      if (speed > 0) {
        f.vx *= bottom / speed;
        f.vy *= bottom / speed;
      } else f.vx = bottom;
    }

    const s = Math.hypot(f.vx, f.vy);
    if (solid(f.x + (f.vx / s) * g.look, f.y + (f.vy / s) * g.look)) {
      const sign = i % 2 ? 1 : -1;
      let turned = false;
      for (const turn of [sign * ROTATE, -sign * ROTATE]) {
        const c = Math.cos(turn);
        const sn = Math.sin(turn);
        const rx = f.vx * c - f.vy * sn;
        const ry = f.vx * sn + f.vy * c;
        if (!solid(f.x + (rx / s) * g.look, f.y + (ry / s) * g.look)) {
          f.vx = rx;
          f.vy = ry;
          turned = true;
          break;
        }
      }
      if (!turned) {
        f.vx = -f.vx;
        f.vy = -f.vy;
      }
    }

    const nx = f.x + f.vx * dt;
    const ny = f.y + f.vy * dt;
    if (solid(nx, ny)) {
      f.vx = -f.vx;
      f.vy = -f.vy;
    } else {
      f.x = nx;
      f.y = ny;
    }
  }
}

interface Species {
  /** Indexed [tilt][frame]; one tilt row means the sprite never pitches. */
  frames: Sprite[][];
  alpha: number;
  /** Glow dot relative to the sprite centre, mirrored with facing. */
  glow?: { x: number; y: number; size: number };
}

export interface Fishes {
  update(state: GameState, view: View, dt: number): void;
  draw(ctx: CanvasRenderingContext2D, view: View): void;
  /** Glowing dots of deep-water fish, drawn after the darkness pass. */
  drawGlow(ctx: CanvasRenderingContext2D, view: View): void;
}

export function createFish(): Fishes {
  const small = smallFishFrames();
  const smallSpecies = Object.fromEntries(
    Object.entries(FISH_SWAPS).map(([zone, swaps]) => [
      zone,
      swaps.map((swap): Species => ({
        frames: [small.map((rows) => buildSprite(rows, swap))],
        alpha: zone === 'abyss' ? 0.55 : 1,
        glow: zone === 'abyss' ? { x: 3, y: 1, size: 1 } : undefined,
      })),
    ]),
  ) as Record<string, Species[]>;
  const reef = (zone: keyof typeof BIG_FISH): Species[] =>
    BIG_FISH[zone].map(({ frames, swap }) => ({
      frames: tiltedFrames(frames()).map((tilt) => tilt.map((rows) => buildSprite(rows, swap))),
      alpha: 1,
    }));
  const bigSpecies: Record<string, Species[]> = {
    shallows: reef('shallows'),
    kelp: reef('kelp'),
    abyss: [
      {
        frames: [ghostFrames().map((rows) => buildSprite(rows, GHOST_SWAP))],
        alpha: 0.3,
        glow: { x: GHOST_SIZE.w / 2 - 3, y: -GHOST_SIZE.h / 2 + 2.5, size: 2 },
      },
    ],
  };

  let seen: GameState | null = null;
  let seenSeed = NaN;
  const chunks: (Group[] | undefined)[] = [];
  let groups: Group[] = [];
  let total = 0;

  const pitch = new WeakMap<Fish, number>();

  const speciesOf = (g: Group): Species => (g.big ? bigSpecies : smallSpecies)[g.zone][g.species];

  const offscreen = (view: View, x: number, y: number, r: number) =>
    x < view.camX - r ||
    x > view.camX + WIDTH + r ||
    y < view.camY - r ||
    y > view.camY + HEIGHT + r;

  return {
    update(state, view, dt) {
      const { world } = state;
      let changed = false;
      if (state !== seen || state.seed !== seenSeed) {
        chunks.length = 0;
        total = 0;
        seen = state;
        seenSeed = state.seed;
        changed = true;
      }
      const [first, last] = activeChunks(view.camY, Math.ceil((world.height * TILE) / CHUNK));
      for (let c = 0; c < chunks.length; c++)
        if (chunks[c] && (c < first || c > last)) {
          chunks[c] = undefined;
          changed = true;
        }
      const solid: Solid = (x, y) => isSolid(world, x, y);
      for (let c = first; c <= last; c++)
        if (!chunks[c]) {
          chunks[c] = spawnChunk(
            state.seed,
            c,
            world.width * TILE,
            (y) => zoneAt(world, y),
            solid,
            MAX_FISH - total,
          );
          total += chunks[c]!.reduce((sum, g) => sum + g.fish.length, 0);
          changed = true;
        }
      if (changed) {
        groups = chunks.flatMap((c) => c ?? []);
        total = groups.reduce((sum, g) => sum + g.fish.length, 0);
      }

      const step = Math.min(dt, 0.1);
      for (const g of groups) {
        stepGroup(g, step, state.player.pos, solid);
        if (!g.big || speciesOf(g).frames.length === 1) continue;
        for (const f of g.fish) {
          const target = clamp(Math.atan2(f.vy, Math.abs(f.vx)), -MAX_PITCH, MAX_PITCH);
          pitch.set(f, easeAngle(pitch.get(f) ?? target, target, PITCH_RATE, step));
        }
      }
    },

    draw(ctx, view) {
      for (const g of groups) {
        const species = speciesOf(g);
        const reach = Math.max(species.frames[0][0].w, species.frames[0][0].h);
        ctx.globalAlpha = species.alpha;
        for (let i = 0; i < g.fish.length; i++) {
          const f = g.fish[i];
          if (offscreen(view, f.x, f.y, reach)) continue;
          const tilts = species.frames;
          const row = tilts[tilts.length === 1 ? 0 : tiltIndex(pitch.get(f) ?? 0)];
          const wag = row.length === 3;
          const beat = Math.floor(view.time * (g.big ? (wag ? 3 : 2) : 6) + i * 0.37);
          const frame = row[wag ? WAG_CYCLE[beat & 3] : beat & 1];
          ctx.drawImage(
            f.vx < 0 ? frame.left : frame.right,
            Math.round(f.x - view.camX - frame.w / 2),
            Math.round(f.y - view.camY - frame.h / 2),
          );
        }
      }
      ctx.globalAlpha = 1;
    },

    drawGlow(ctx, view) {
      ctx.fillStyle = '#ffe9a0';
      for (const g of groups) {
        const { glow } = speciesOf(g);
        if (!glow) continue;
        for (let i = 0; i < g.fish.length; i++) {
          const f = g.fish[i];
          if (offscreen(view, f.x, f.y, 24)) continue;
          const side = f.vx < 0 ? -1 : 1;
          const gx = Math.round(f.x - view.camX + side * glow.x);
          const gy = Math.round(f.y - view.camY + glow.y);
          const pulse = 0.6 + 0.4 * Math.sin(view.time * 2 + i);
          ctx.globalAlpha = 0.25 * pulse;
          ctx.fillRect(gx - 1, gy - 1, glow.size + 2, glow.size + 2);
          ctx.globalAlpha = 0.9 * pulse;
          ctx.fillRect(gx, gy, glow.size, glow.size);
        }
      }
      ctx.globalAlpha = 1;
    },
  };
}
