import type { GameState, Resource, Vec } from '../sim/types';
import { TEPPO_HAND, TEPPO_TIP, teppoPoint } from './entities';
import { hash } from './hash';
import { drawRope, ropePoints } from './rope';
import { HEIGHT, WIDTH, type View } from './view';

const CAP = 320;
const FIBRES = ['#e8d8b0', '#c27b3a', '#f2ead0'];
const SNAP_SECONDS = 1.3;
const SNAP_FADE = 0.5;
const SNAP_SINK = 90;
const SNAP_DRAG = 0.96;
/** Length in px of the rope end left hanging from the diver. */
const SNAP_STUB = 14;

interface RopePiece {
  pts: Vec[];
  prev: Vec[];
  /** Fixed end, or null when the piece floats free. */
  anchor: Vec | null;
  seg: number;
  life: number;
}
const MOTES = 36;
const BUBBLE = 1;
const SPARK = 2;

const RESOURCE_COLOURS: Record<Resource, string> = {
  shell: '#f2d0c0',
  stone: '#c8ccd4',
  kelp: '#6bd46b',
  scrap: '#ff9b3d',
  pearl: '#ffffff',
};

export interface Particles {
  update(state: GameState, view: View, dt: number): void;
  drawMotes(ctx: CanvasRenderingContext2D, view: View): void;
  draw(ctx: CanvasRenderingContext2D, view: View): void;
  /** The cut rope falling away; drawn after the darkness pass like the rope itself. */
  drawRopes(ctx: CanvasRenderingContext2D, view: View): void;
}

export function createParticles(): Particles {
  const x = new Float32Array(CAP);
  const y = new Float32Array(CAP);
  const vx = new Float32Array(CAP);
  const vy = new Float32Array(CAP);
  const life = new Float32Array(CAP);
  const maxLife = new Float32Array(CAP);
  const size = new Uint8Array(CAP);
  const kind = new Uint8Array(CAP);
  const colour: string[] = Array(CAP).fill('#ffffff');
  let next = 0;
  let seed = 0x2545f491;

  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };

  function spawn(
    px: number,
    py: number,
    sx: number,
    sy: number,
    seconds: number,
    pixels: number,
    kindOf: number,
    tint: string,
  ): void {
    const i = next;
    next = (next + 1) % CAP;
    x[i] = px;
    y[i] = py;
    vx[i] = sx;
    vy[i] = sy;
    life[i] = maxLife[i] = seconds;
    size[i] = pixels;
    kind[i] = kindOf;
    colour[i] = tint;
  }

  function burst(at: Vec, count: number, tints: string[], speed: number, seconds: number): void {
    for (let n = 0; n < count; n++) {
      const angle = rand() * Math.PI * 2;
      const v = speed * (0.35 + rand() * 0.65);
      spawn(
        at.x,
        at.y,
        Math.cos(angle) * v,
        Math.sin(angle) * v,
        seconds * (0.6 + rand() * 0.4),
        rand() < 0.3 ? 2 : 1,
        SPARK,
        tints[n % tints.length],
      );
    }
  }

  function bubble(px: number, py: number): void {
    spawn(
      px,
      py,
      0,
      -(14 + rand() * 14),
      2.5 + rand() * 2,
      1 + Math.floor(rand() * 3),
      BUBBLE,
      '#dff4ff',
    );
  }

  const pieces: RopePiece[] = [];

  function makePiece(from: Vec, to: Vec, count: number, anchored: boolean, kick: Vec): RopePiece {
    const pts: Vec[] = [];
    const prev: Vec[] = [];
    for (let i = 0; i <= count; i++) {
      const f = i / count;
      const p = { x: from.x + (to.x - from.x) * f, y: from.y + (to.y - from.y) * f };
      pts.push(p);
      prev.push({ x: p.x - (kick.x * f) / 60, y: p.y - (kick.y * f) / 60 });
    }
    const seg = Math.hypot(to.x - from.x, to.y - from.y) / count;
    return { pts, prev, anchor: anchored ? { ...from } : null, seg, life: SNAP_SECONDS };
  }

  /** The cut rope falls in two: the Teppo end hangs from his hand and whips, the diver's stub flies off. */
  function snapRope(state: GameState, view: View, at: Vec): void {
    const hand = teppoPoint(state, view, TEPPO_HAND);
    const length = Math.hypot(at.x - hand.x, at.y - hand.y) || 1;
    const ux = (at.x - hand.x) / length;
    const uy = (at.y - hand.y) / length;
    const cut = { x: at.x - ux * SNAP_STUB, y: at.y - uy * SNAP_STUB };
    const side = rand() < 0.5 ? -1 : 1;
    pieces.push(
      makePiece(hand, cut, 14, true, {
        x: -uy * side * 220 - ux * 90,
        y: ux * side * 220 - uy * 90,
      }),
      makePiece(cut, at, 4, false, { x: ux * 70 + uy * side * 60, y: uy * 70 - ux * side * 60 }),
    );
    burst(cut, 8, FIBRES, 40, 0.5);
  }

  function stepPieces(dt: number): void {
    const steps = Math.max(1, Math.round(dt * 60));
    for (let i = pieces.length - 1; i >= 0; i--) {
      const piece = pieces[i];
      piece.life -= dt;
      if (piece.life <= 0) {
        pieces.splice(i, 1);
        continue;
      }
      for (let s = 0; s < steps; s++) {
        piece.pts.forEach((p, n) => {
          if (piece.anchor && n === 0) return;
          const q = piece.prev[n];
          const nx = p.x + (p.x - q.x) * SNAP_DRAG;
          const ny = p.y + (p.y - q.y) * SNAP_DRAG + SNAP_SINK / 3600;
          piece.prev[n] = { x: p.x, y: p.y };
          p.x = nx;
          p.y = ny;
        });
        for (let pass = 0; pass < 3; pass++)
          for (let n = 1; n < piece.pts.length; n++) {
            const a = piece.pts[n - 1];
            const b = piece.pts[n];
            const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
            const fixed = piece.anchor !== null && n === 1;
            const pull = (d - piece.seg) / d / (fixed ? 1 : 2);
            const dx = (b.x - a.x) * pull;
            const dy = (b.y - a.y) * pull;
            if (!fixed) {
              a.x += dx;
              a.y += dy;
            }
            b.x -= dx;
            b.y -= dy;
          }
      }
    }
  }

  function handleEvents(state: GameState, view: View): void {
    for (const event of state.events) {
      switch (event.type) {
        case 'collect':
          burst(event.pos, 8, [RESOURCE_COLOURS[event.resource], '#ffffff'], 40, 0.6);
          break;
        case 'attack':
          for (let n = 0; n < 3; n++)
            bubble(event.pos.x + rand() * 6 - 3, event.pos.y + rand() * 6 - 3);
          break;
        case 'hit':
          burst(event.pos, 6, ['#ffffff', '#ffe066'], 50, 0.35);
          break;
        case 'hurt':
          burst(event.pos, 10, ['#ff5e5e', '#a8284a'], 55, 0.5);
          break;
        case 'kill':
          burst(event.pos, 16, ['#ffffff', '#e58cff', '#ffe066'], 70, 0.7);
          for (let n = 0; n < 5; n++) bubble(event.pos.x + rand() * 10 - 5, event.pos.y);
          break;
        case 'spearHit':
          burst(event.pos, 8, ['#ffe066', '#ffffff'], 45, 0.4);
          burst(event.pos, 4, FIBRES, 30, 0.5);
          break;
        case 'ropeHack':
          burst(event.pos, 6, FIBRES, 32, 0.5);
          break;
        case 'ropeSnap':
          burst(event.pos, 10, ['#ffffff', ...FIBRES], 60, 0.5);
          snapRope(state, view, event.pos);
          break;
        case 'spearThrow': {
          const hand = teppoPoint(state, view, TEPPO_HAND);
          for (let n = 0; n < 5; n++) bubble(hand.x + rand() * 8 - 4, hand.y + rand() * 8 - 4);
          break;
        }
        case 'spearWindup': {
          const tip = teppoPoint(state, view, TEPPO_TIP);
          burst(tip, 5, ['#ffffff', '#5fe0d0'], 22, 0.4);
          break;
        }
        case 'lungeWindup':
          for (let n = 0; n < 10; n++) {
            const angle = (n / 10) * Math.PI * 2;
            const c = Math.cos(angle);
            const s = Math.sin(angle);
            spawn(
              event.pos.x + c * 24,
              event.pos.y + s * 24,
              -s * 50 - c * 20,
              c * 50 - s * 20,
              0.5,
              1,
              SPARK,
              n % 2 === 0 ? '#ff5e5e' : '#ffe066',
            );
          }
          break;
        case 'lunge':
          for (let n = 0; n < 8; n++)
            bubble(event.pos.x + rand() * 16 - 8, event.pos.y + rand() * 16 - 8);
          break;
        case 'tetherBreak':
          burst(event.pos, 18, ['#ffe066', '#ff9b3d', '#ffffff'], 80, 0.6);
          break;
        case 'teppoArrives':
          burst(event.pos, 30, ['#5fe0d0', '#ffffff', '#2a9e8c'], 90, 1);
          break;
        case 'phase2':
          burst(event.pos, 30, ['#ff4fd8', '#ff5e5e', '#ffffff'], 90, 1);
          break;
        case 'claim':
          burst(event.pos, 48, ['#ffe066', '#ffffff', '#5fe0d0', '#ff4fd8'], 100, 1.4);
          break;
        case 'defeat':
          burst(event.pos, 32, ['#ff5e5e', '#a8284a', '#10141f'], 70, 1.2);
          break;
        case 'craft':
          burst(state.player.pos, 12, ['#ffe066', '#ffffff', '#5fe0d0'], 50, 0.7);
          break;
        default:
          break;
      }
    }
  }

  return {
    update(state, view, dt) {
      handleEvents(state, view);
      stepPieces(dt);
      const { player, world, teppo } = state;
      if (rand() < dt * 3.5) bubble(player.pos.x + player.facing * 4, player.pos.y - 4);
      if (teppo.action?.kind === 'lunge' && teppo.action.phase === 'active' && rand() < dt * 45)
        bubble(teppo.pos.x + rand() * 14 - 7, teppo.pos.y + rand() * 20 - 10);
      for (const pocket of world.airPockets) {
        const sx = pocket.pos.x - view.camX;
        const sy = pocket.pos.y - view.camY;
        if (sx < -pocket.radius || sx > WIDTH + pocket.radius) continue;
        if (sy < -pocket.radius || sy > HEIGHT + pocket.radius) continue;
        if (rand() < dt * 4)
          bubble(
            pocket.pos.x + (rand() * 2 - 1) * pocket.radius * 0.7,
            pocket.pos.y + pocket.radius * 0.5,
          );
      }

      for (let i = 0; i < CAP; i++) {
        if (life[i] <= 0) continue;
        life[i] -= dt;
        if (kind[i] === BUBBLE) vx[i] = Math.sin((maxLife[i] - life[i]) * 4 + i) * 5;
        else {
          const drag = Math.max(0, 1 - 2.5 * dt);
          vx[i] *= drag;
          vy[i] *= drag;
        }
        x[i] += vx[i] * dt;
        y[i] += vy[i] * dt;
      }
    },

    drawMotes(ctx, view) {
      ctx.fillStyle = '#dff4ff';
      for (let i = 0; i < MOTES; i++) {
        const depth = 0.3 + 0.7 * hash(i, 2);
        const px =
          (((hash(i, 0) * WIDTH -
            view.camX * depth +
            view.time * 4 * depth +
            Math.sin(view.time * 0.4 + i) * 6) %
            WIDTH) +
            WIDTH) %
          WIDTH;
        const py =
          (((hash(i, 1) * HEIGHT - view.camY * depth + view.time * 2 * depth) % HEIGHT) + HEIGHT) %
          HEIGHT;
        ctx.globalAlpha = 0.2 + 0.4 * depth;
        const s = depth > 0.8 ? 2 : 1;
        ctx.fillRect(Math.floor(px), Math.floor(py), s, s);
      }
      ctx.globalAlpha = 1;
    },

    drawRopes(ctx, view) {
      for (const piece of pieces) {
        const dense: Vec[] = [];
        for (let n = 1; n < piece.pts.length; n++)
          dense.push(
            ...ropePoints(piece.pts[n - 1], piece.pts[n], { sag: 0, wobble: 0, speed: 0 }, 0).slice(
              0,
              -1,
            ),
          );
        dense.push(piece.pts[piece.pts.length - 1]);
        ctx.globalAlpha = Math.min(1, piece.life / SNAP_FADE);
        drawRope(ctx, dense, view.camX, view.camY, 0.3, false, false);
      }
      ctx.globalAlpha = 1;
    },

    draw(ctx, view) {
      for (let i = 0; i < CAP; i++) {
        if (life[i] <= 0) continue;
        const px = Math.round(x[i] - view.camX);
        const py = Math.round(y[i] - view.camY);
        if (px < -4 || px > WIDTH + 4 || py < -4 || py > HEIGHT + 4) continue;
        const fade = Math.min(1, (life[i] / maxLife[i]) * 2);
        ctx.fillStyle = colour[i];
        if (kind[i] === BUBBLE) {
          ctx.globalAlpha = 0.8 * fade;
          if (size[i] >= 3) {
            ctx.fillRect(px + 1, py, 1, 1);
            ctx.fillRect(px, py + 1, 1, 1);
            ctx.fillRect(px + 2, py + 1, 1, 1);
            ctx.fillRect(px + 1, py + 2, 1, 1);
          } else ctx.fillRect(px, py, size[i], size[i]);
        } else {
          ctx.globalAlpha = fade;
          ctx.fillRect(px, py, size[i], size[i]);
        }
      }
      ctx.globalAlpha = 1;
    },
  };
}
