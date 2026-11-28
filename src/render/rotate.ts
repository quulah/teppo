import { PixGrid } from './pixgrid';

const TAU = Math.PI * 2;

/** Side of the square canvas a w x h grid needs to rotate without clipping; same parity as the grid so the pivot sits on a pixel centre. */
export function rotatedSize(w: number, h: number, margin = 2): number {
  const side = Math.ceil(Math.hypot(w, h)) + margin;
  return side % 2 === w % 2 ? side : side + 1;
}

/**
 * Rotates a character grid clockwise by `angle` radians about its centre, nearest-neighbour:
 * every output cell samples one source cell, so only source characters appear. Needs w and h of equal parity.
 */
export function rotateGrid(rows: string[], angle: number): string[] {
  const h = rows.length;
  const w = rows[0].length;
  const size = rotatedSize(w, h);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const half = size / 2;
  const out: string[] = [];
  for (let y = 0; y < size; y++) {
    let line = '';
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - half;
      const dy = y + 0.5 - half;
      const sx = Math.floor(dx * cos + dy * sin + w / 2 + 1e-9);
      const sy = Math.floor(-dx * sin + dy * cos + h / 2 + 1e-9);
      line += sx >= 0 && sy >= 0 && sx < w && sy < h ? rows[sy][sx] : '.';
    }
    out.push(line);
  }
  return out;
}

/** The sprite rotated to each of `steps` evenly spaced angles, then given a one-pixel outline. */
export function rotatedVariants(rows: string[], steps: number, outline = true): string[][] {
  return Array.from({ length: steps }, (_, i) => {
    const rotated = rotateGrid(rows, (i * TAU) / steps);
    if (!outline) return rotated;
    const g = PixGrid.from(rotated);
    g.outline();
    return g.rows();
  });
}

/** Index of the variant closest to `angle`. */
export function pickStep(angle: number, steps: number): number {
  const turns = angle / TAU;
  return (((Math.round((turns - Math.floor(turns)) * steps) % steps) + steps) % steps) | 0;
}

/** The angle, in (-PI, PI], that `pickStep` would draw. */
export function snapAngle(angle: number, steps: number): number {
  const step = pickStep(angle, steps);
  return step > steps / 2 ? ((step - steps) * TAU) / steps : (step * TAU) / steps;
}

/** Moves `current` toward `target` by the shortest way, exponentially at `rate` per second. */
export function easeAngle(current: number, target: number, rate: number, dt: number): number {
  let diff = (target - current) % TAU;
  if (diff > Math.PI) diff -= TAU;
  else if (diff < -Math.PI) diff += TAU;
  return current + diff * (1 - Math.exp(-rate * dt));
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}
