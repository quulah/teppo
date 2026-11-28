import { hash } from './hash';

/** Largest sideways reach of an eroded or grown rock face, in pixels. */
export const MAX_EDGE = 3;

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Smooth value noise in [0, 1) with one lattice point every `period` pixels. */
export function noise1(x: number, period: number, seed: number): number {
  const i = Math.floor(x / period);
  const f = smooth(x / period - i);
  return hash(i, seed) * (1 - f) + hash(i + 1, seed) * f;
}

export function noise2(x: number, y: number, period: number, seed: number): number {
  const ix = Math.floor(x / period);
  const iy = Math.floor(y / period);
  const fx = smooth(x / period - ix);
  const fy = smooth(y / period - iy);
  const top = hash(ix + iy * 7919, seed) * (1 - fx) + hash(ix + 1 + iy * 7919, seed) * fx;
  const bottom =
    hash(ix + (iy + 1) * 7919, seed) * (1 - fx) + hash(ix + 1 + (iy + 1) * 7919, seed) * fx;
  return top * (1 - fy) + bottom * fy;
}

/**
 * How far the rock face on a tile boundary sits from the straight tile edge: positive erodes into
 * the rock, negative grows into the water. `line` is the boundary's pixel coordinate and `along`
 * the position along it, so both tiles sharing the boundary agree.
 */
export function edgeOffset(horizontal: boolean, line: number, along: number): number {
  const seed = (horizontal ? 1013 : 2027) + line * 31;
  const n = 0.8 * noise1(along, 8, seed) + 0.2 * noise1(along, 3, seed + 1);
  return Math.max(-MAX_EDGE, Math.min(MAX_EDGE, Math.round((n - 0.45) * 9)));
}
