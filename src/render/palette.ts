import type { ZoneName } from '../sim/types';

/** One shared palette; sprite grids index into it by character. '.' is transparent. */
export const PALETTE: Record<string, string> = {
  k: '#10141f',
  w: '#ffffff',
  W: '#e8f4ff',
  y: '#ffd23f',
  Y: '#fff2a8',
  o: '#ff9b3d',
  O: '#c27b3a',
  q: '#7a4a22',
  r: '#ff5e5e',
  R: '#a8284a',
  p: '#e58cff',
  P: '#9b4fc9',
  m: '#ff4fd8',
  M: '#ff9ae8',
  b: '#4fa3e0',
  B: '#1b6f9c',
  c: '#5fe0d0',
  C: '#2a9e8c',
  g: '#6bd46b',
  G: '#2f8f4e',
  h: '#1d5a3a',
  n: '#8a8f98',
  N: '#555a66',
  s: '#f2d0c0',
  S: '#c9a08c',
  t: '#7fae44',
  T: '#4a6a28',
  d: '#9fb4c4',
  D: '#6e8497',
  x: '#10141f',
  a: '#bfe9ff',
  u: '#1c2f66',
  U: '#5a86d6',
};

export const UI = {
  text: '#e8f4ff',
  dim: '#7f97a8',
  good: '#8fe08f',
  warn: '#ff6b5e',
  highlight: '#ffe066',
  panel: '#0b1424',
  panelEdge: '#3b6a8c',
  hp: '#e0485a',
  oxygen: '#4fc3f7',
  boss: '#c02a5a',
};

export const WATER: Record<ZoneName, string> = {
  shallows: '#2a8fc0',
  kelp: '#145a62',
  abyss: '#08142c',
  lair: '#1a0b24',
};

export const AMBIENT: Record<ZoneName, string> = {
  shallows: '#06324f',
  kelp: '#04201f',
  abyss: '#02040d',
  lair: '#0c0414',
};

/** Ambient darkness alpha at the top of each zone; it eases to the next zone's value. */
export const DARKNESS: Record<ZoneName, number> = {
  shallows: 0,
  kelp: 0.45,
  abyss: 0.88,
  lair: 0.92,
};

export const TERRAIN: Record<ZoneName, { base: string; light: string; dark: string }> = {
  shallows: { base: '#6b5d6e', light: '#9a8a92', dark: '#3f3547' },
  kelp: { base: '#3d4b46', light: '#5f7468', dark: '#222d2c' },
  abyss: { base: '#2c3040', light: '#454b63', dark: '#161926' },
  lair: { base: '#3a2144', light: '#5b3868', dark: '#1d0f26' },
};

export const PLANT_COLOURS: Record<ZoneName, string[]> = {
  shallows: ['#4fae4a', '#6bd46b', '#8fe08f'],
  kelp: ['#2f8f4e', '#3fae6a', '#1d6f4a'],
  abyss: ['#2a9e8c', '#5fe0d0', '#4a6fd0'],
  lair: ['#9b4fc9', '#c07be0', '#5f3a9a'],
};

export function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function mixColour(a: string, b: string, t: number): [number, number, number] {
  const [ar, ag, ab] = rgb(a);
  const [br, bg, bb] = rgb(b);
  return [lerp(ar, br, t), lerp(ag, bg, t), lerp(ab, bb, t)];
}
