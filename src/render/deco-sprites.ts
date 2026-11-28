import type { ZoneName } from '../sim/types';
import { hash } from './hash';
import { PixGrid } from './pixgrid';

/** Which rock face a piece grows on; side pieces are drawn for a face on their right and mirrored. */
export type Surface = 'top' | 'side' | 'under';

export interface DecoKind {
  id: string;
  zones: ZoneName[];
  surface: Surface;
  weight: number;
  variants: string[][];
  /** Drawn every frame with a gentle sway instead of baked into the terrain. */
  sways?: boolean;
  /** RGB triplet of the faint light the piece gives off. */
  glow?: string;
  /** Characters '1' '2' '3' take the zone's rock colours. */
  rock?: boolean;
}

const rnd = (v: number, n: number) => hash(v * 977 + n, 41);
const R = Math.round;

function grid(w: number, h: number, draw: (p: PixGrid) => void): string[] {
  const p = new PixGrid(w, h);
  draw(p);
  return p.rows();
}

const make = (count: number, build: (v: number) => string[]) =>
  Array.from({ length: count }, (_, v) => build(v));

/** Turns a piece that grows upward into one that grows leftward from a wall on its right. */
function toWall(rows: string[]): string[] {
  const h = rows.length;
  const w = rows[0].length;
  return Array.from({ length: w }, (_, y) =>
    Array.from({ length: h }, (_, x) => rows[x][w - 1 - y]).join(''),
  );
}

function branches(
  p: PixGrid,
  x: number,
  y: number,
  dx: number,
  len: number,
  depth: number,
  v: number,
  seed: number,
  main: string,
  tip: string,
): void {
  for (let i = 0; i < len; i++) {
    p.set(R(x), R(y), i === len - 1 ? tip : main);
    if (depth >= 1) p.set(R(x) + 1, R(y), i === len - 1 ? tip : main);
    y -= 1;
    x += dx;
    if (depth > 0 && i >= 2 && i < len - 2 && rnd(v, seed + i) < 0.4)
      branches(
        p,
        x,
        y,
        rnd(v, seed + i + 50) < 0.5 ? -0.7 : 0.7,
        len - i - 1,
        depth - 1,
        v,
        seed + i * 3 + 1,
        main,
        tip,
      );
  }
}

const branchCoral = (v: number, main: string, shade: string, tip: string) =>
  grid(14, 14, (p) => {
    branches(p, 6, 13, (rnd(v, 1) - 0.5) * 0.4, 10 + Math.floor(rnd(v, 2) * 3), 2, v, 3, main, tip);
    p.rect(4, 12, 9, 13, shade, main);
    p.rect(5, 13, 8, 13, shade);
  });

const brainCoral = (v: number, main: string, groove: string, light: string) =>
  grid(13, 8, (p) => {
    p.ellipse(6.5, 8, 6.5 - (v % 2) * 0.5, 7.5, main);
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 13; x++)
        if (
          p.get(x, y) === main &&
          (x * 2 + y + v * 2 + R(Math.sin(y * 1.3 + x * 0.4 + v) * 1.4)) % 4 === 0
        )
          p.set(x, y, groove);
    p.set(3, 1, light);
    p.set(4, 0, light);
    p.set(5, 0, light);
  });

const fanCoral = (v: number, main: string, shade: string) =>
  grid(15, 14, (p) => {
    p.rect(7, 11, 7, 13, shade);
    const rays = 15;
    for (let i = 0; i < rays; i++) {
      const a = -1.2 + (i * 2.4) / (rays - 1) + (rnd(v, i) - 0.5) * 0.08;
      const ex = 7 + Math.sin(a) * 9;
      const ey = 12 - Math.cos(a) * 11;
      p.line(7, 12, R(ex), R(ey), i % 2 ? main : shade);
      p.set(R(ex), R(ey), main);
    }
  });

const anemone = (v: number, body: string, tip: string, size = 9) =>
  grid(size, size, (p) => {
    const mid = (size - 1) / 2;
    p.rect(R(mid) - 2, size - 2, R(mid) + 2, size - 1, body);
    for (let i = 0; i < 5; i++) {
      const len = size - 4 - R(rnd(v, i) * 2);
      const ex = R(mid + (i - 2) * 1.5);
      p.line(R(mid + (i - 2) * 0.7), size - 3, ex, size - 3 - len, body);
      p.set(ex, size - 3 - len, tip);
    }
  });

const grassTuft = (v: number) =>
  grid(9, 9, (p) => {
    for (let i = 0; i < 5; i++) {
      const x = 1 + i * 1.6;
      const len = 4 + R(rnd(v, i) * 4);
      p.line(R(x), 8, R(x + (rnd(v, i + 9) - 0.5) * 3), 8 - len, i % 2 ? 'g' : 'G');
    }
  });

const sandPatch = (v: number) =>
  grid(14, 4, (p) => {
    for (let x = 0; x < 14; x++) {
      const top = 3 - R(Math.sin((x / 13) * Math.PI) * 2.4 * (0.7 + 0.3 * rnd(v, x)));
      for (let y = top; y < 4; y++) p.set(x, y, y === top ? 'j' : y === 3 ? 'v' : 'l');
    }
    const sx = 4 + R(rnd(v, 30) * 5);
    p.set(sx, 1, 'w');
    p.set(sx + 1, 1, 's');
    p.set(sx, 2, 's');
    p.set(sx + 1, 2, 'S');
  });

const mossTuft = (v: number) =>
  grid(10, 5, (p) => {
    for (let x = 0; x < 10; x++) {
      const h = 1 + R(Math.sin((x / 9) * Math.PI) * 2.6 + rnd(v, x));
      for (let y = 5 - h; y < 5; y++) p.set(x, y, y === 5 - h ? 'z' : y === 4 ? 'F' : 'E');
    }
  });

const holdfast = (v: number) =>
  grid(9, 10, (p) => {
    p.ellipse(4.5, 8, 3.6, 2.2, 'q');
    p.rect(2, 9, 7, 9, 'O');
    p.set(3, 7, 'O');
    for (let i = 0; i < 3; i++) {
      const x = 2 + i * 2;
      p.line(x, 6, x + R((rnd(v, i) - 0.5) * 2), 1 + R(rnd(v, i + 4) * 3), i === 1 ? 'g' : 'G');
    }
  });

const cluster = (v: number, w: number, h: number, shell: string, shade: string) =>
  grid(w, h, (p) => {
    const cones = 3 + (v % 2);
    for (let i = 0; i < cones; i++) {
      const x = R(((i + 0.3 + rnd(v, i) * 0.4) * (w - 2)) / cones);
      const y = h - 2 - R(rnd(v, i + 6) * (h - 3));
      p.rect(x, y, x + 1, y + 1, shell);
      p.set(x + 1, y + 1, shade);
      p.set(x, y, shade === 'i' ? 'k' : 'N');
    }
    p.rect(0, h - 1, w - 1, h - 1, shade, '.');
  });

const tubeworm = (v: number, tube: string, shade: string, plume: string) =>
  grid(9, 10, (p) => {
    for (let i = 0; i < 3; i++) {
      const x = 1 + i * 3;
      const top = 3 + R(rnd(v, i) * 3);
      p.rect(x, top, x + 1, 9, tube);
      p.rect(x + 1, top, x + 1, 9, shade);
      p.set(x - 1, top - 1, plume);
      p.set(x, top - 2 + (i % 2), plume);
      p.set(x + 2, top - 1, plume);
      p.set(x + 1, top - 1, plume);
    }
  });

const sponge = (v: number, body: string, shade: string) =>
  grid(8, 8, (p) => {
    for (let i = 0; i < 2; i++) {
      const x = i * 4;
      const top = 1 + R(rnd(v, i) * 3) + i;
      p.rect(x, top, x + 3, 7, body);
      p.rect(x + 3, top, x + 3, 7, shade);
      p.rect(x + 1, top, x + 2, top, 'k');
      p.set(x, top + 3, shade);
    }
  });

const tubeSponge = (v: number) =>
  grid(9, 11, (p) => {
    for (let i = 0; i < 3; i++) {
      const x = i * 3;
      const top = 1 + R(rnd(v, i) * 5);
      p.rect(x, top, x + 2, 10, 'H');
      p.rect(x + 2, top, x + 2, 10, 'I');
      p.set(x + 1, top, 'N');
      p.set(x, top, 'I');
    }
  });

const mushroom = (v: number, bright: string, mid: string, dark: string) =>
  grid(8, 9, (p) => {
    p.ellipse(4, 3.5, 4, 3.2, mid);
    p.rect(0, 5, 7, 5, dark, mid);
    p.rect(3, 6, 4, 8, dark);
    p.set(3, 1, bright);
    p.set(5, 2 + (v % 2), bright);
    p.set(2, 3, bright);
  });

const crystal = (v: number, bright: string, mid: string, dark: string) =>
  grid(11, 12, (p) => {
    const spikes = [
      [0, 4, 6 + R(rnd(v, 1) * 2)],
      [3, 5, 10 + R(rnd(v, 2) * 2)],
      [7, 4, 5 + R(rnd(v, 3) * 3)],
    ];
    for (const [x, w, h] of spikes) {
      p.poly(
        [
          [x, 12],
          [x + w, 12],
          [x + w - 1, 12 - h + 2],
          [x + w / 2 - 0.5, 12 - h],
        ],
        mid,
      );
      p.line(x, 11, x + w / 2 - 1, 12 - h + 1, bright);
      p.line(x + w - 1, 11, x + w - 1, 12 - h + 3, dark);
    }
  });

const column = (v: number) =>
  grid(8, 12, (p) => {
    const top = 2 + R(rnd(v, 1) * 3);
    for (let x = 1; x < 7; x++) {
      const t = top + R(rnd(v, x + 5) * 2);
      p.rect(x, t, x, 11, x < 3 ? '1' : x > 4 ? '3' : '2');
    }
    p.rect(0, 10, 7, 11, '2');
    p.rect(0, 11, 7, 11, '3');
    p.rect(1, 6 + (v % 3), 6, 6 + (v % 3), '3');
    p.set(0, 10, '1');
  });

const ruinPiece = (v: number) =>
  grid(12, 8, (p) => {
    p.rect(0, 2, 11, 7, '2');
    p.rect(0, 2, 11, 2, '1');
    p.rect(0, 7, 11, 7, '3');
    p.rect(2, 4, 9, 5, '3');
    p.rect(3, 4, 8, 4, '1');
    p.rect(v % 2 ? 7 : 0, 2, v % 2 ? 11 : 4, 3 + (v % 2), '.');
    p.set(0, 2, '.');
    p.set(11, 2, '.');
  });

const rune = (v: number, bright: string, mid: string) =>
  grid(7, 10, (p) => {
    p.rect(1, 1, 5, 9, '2');
    p.rect(1, 1, 1, 9, '1');
    p.rect(5, 1, 5, 9, '3');
    p.rect(2, 0, 4, 0, '1');
    const glyph = [
      [3, 3],
      [3, 4],
      [2, 5],
      [4, 5],
      [3, 6],
    ];
    if (v % 2) glyph.push([2, 3], [4, 3]);
    for (const [x, y] of glyph) p.set(x, y, bright);
    p.set(3, 7, mid);
  });

const runePlate = (v: number, bright: string, mid: string) =>
  grid(5, 8, (p) => {
    p.rect(1, 0, 4, 7, '2');
    p.rect(1, 0, 1, 7, '1');
    p.rect(4, 0, 4, 7, '3');
    const y0 = 1 + (v % 2);
    p.rect(2, y0, 3, y0, bright);
    p.rect(2, y0 + 1, 2, y0 + 3, bright);
    p.rect(3, y0 + 2, 3, y0 + 2, mid);
    p.set(3, y0 + 4, mid);
  });

const rubble = (v: number) =>
  grid(11, 4, (p) => {
    p.rect(0, 2, 3, 3, '2');
    p.rect(0, 2, 3, 2, '1');
    p.rect(4 + (v % 2), 1, 7, 3, '2');
    p.rect(4 + (v % 2), 1, 7, 1, '1');
    p.rect(8, 3, 10, 3, '3');
    p.rect(8, 2, 9, 2, '2');
    p.rect(0, 3, 7, 3, '3', '2');
  });

const stalactite = (v: number, wide: number) =>
  grid(wide, 12, (p) => {
    const len = 5 + R(rnd(v, 1) * 7);
    for (let y = 0; y < len; y++) {
      const half = Math.max(0, R(((1 - y / len) * wide) / 2 - 0.2));
      const cx = (wide - 1) / 2 + (rnd(v, 2) - 0.5);
      for (let x = R(cx - half); x <= R(cx + half); x++)
        p.set(x, y, x === R(cx - half) ? '1' : x === R(cx + half) ? '3' : '2');
    }
  });

const algaeStrands = (v: number, main: string, tip: string) =>
  grid(8, 12, (p) => {
    for (let i = 0; i < 4; i++) {
      const len = 5 + R(rnd(v, i) * 6);
      const x = 1 + i * 2;
      for (let y = 0; y < len; y++)
        p.set(x + R(Math.sin(y * 0.8 + i + v) * 0.8), y, y > len - 3 ? tip : main);
    }
  });

const hangingSponge = (v: number, body: string, shade: string) =>
  grid(7, 8, (p) => {
    p.ellipse(3.5, 3, 3.3, 3.2 - (v % 2) * 0.6, body);
    p.rect(2, 0, 4, 0, shade);
    p.set(2, 3, shade);
    p.set(4, 4, shade);
    p.set(3, 6, shade);
  });

const mossStreak = (v: number) =>
  grid(4, 11, (p) => {
    const len = 6 + R(rnd(v, 1) * 5);
    for (let y = 0; y < len; y++) {
      p.set(3, y, y % 3 === 2 ? 'E' : 'z');
      if (y < len - 3 && rnd(v, y + 20) < 0.5) p.set(2, y, 'E');
    }
    p.set(2, len, 'F');
  });

const hangingMushroom = (v: number, bright: string, mid: string) =>
  grid(7, 8, (p) => {
    p.rect(3, 0, 3, 2, mid);
    p.ellipse(3.5, 5.2, 3.3, 2.4, mid);
    p.rect(0, 3, 6, 3, mid, '.');
    p.set(2, 5, bright);
    p.set(4, 4 + (v % 2), bright);
  });

const hangingCrystal = (v: number, bright: string, mid: string, dark: string) =>
  grid(8, 10, (p) => {
    for (const [x, len] of [
      [1, 5 + (v % 3)],
      [4, 8 - (v % 2)],
    ]) {
      p.poly(
        [
          [x, 0],
          [x + 3, 0],
          [x + 2, len - 1],
          [x + 1, len],
        ],
        mid,
      );
      p.line(x, 0, x + 1, len - 1, bright);
      p.line(x + 2, 1, x + 2, len - 2, dark);
    }
  });

const hangingRoot = (v: number, rock: boolean) =>
  grid(7, 10, (p) => {
    const len = 6 + (v % 3);
    for (let y = 0; y < len; y++) {
      const x = 3 + R(Math.sin(y * 0.7 + v) * 1.2);
      p.set(x, y, rock ? '3' : 'q');
      if (y < 3) p.set(x + 1, y, rock ? '2' : 'O');
    }
  });

const kind = (
  id: string,
  zones: ZoneName[],
  surface: Surface,
  weight: number,
  variants: string[][],
  extra: Partial<DecoKind> = {},
): DecoKind => ({ id, zones, surface, weight, variants, ...extra });

const CYAN = '125, 232, 255';
const VIOLET = '216, 168, 255';

const brainColours: [string, string, string][] = [
  ['e', 'f', 'Y'],
  ['o', 'O', 'Y'],
  ['p', 'P', 'M'],
];

export const KINDS: DecoKind[] = [
  kind(
    'branch-pink',
    ['shallows'],
    'top',
    3,
    make(4, (v) => branchCoral(v, 'e', 'f', 'M')),
  ),
  kind(
    'branch-purple',
    ['shallows'],
    'top',
    2,
    make(4, (v) => branchCoral(v + 9, 'p', 'P', 'M')),
  ),
  kind(
    'branch-yellow',
    ['shallows'],
    'top',
    2,
    make(4, (v) => branchCoral(v + 17, 'y', 'O', 'Y')),
  ),
  kind(
    'brain-coral',
    ['shallows'],
    'top',
    3,
    make(6, (v) => brainCoral(v, ...brainColours[v % 3])),
  ),
  kind(
    'fan-coral',
    ['shallows'],
    'top',
    3,
    make(4, (v) => fanCoral(v, v % 2 ? 'r' : 'p', v % 2 ? 'R' : 'P')),
    {
      sways: true,
    },
  ),
  kind(
    'anemone',
    ['shallows'],
    'top',
    3,
    make(4, (v) => anemone(v, v % 2 ? 'o' : 'm', v % 2 ? 'y' : 'M')),
    {
      sways: true,
    },
  ),
  kind('sea-grass', ['shallows'], 'top', 2, make(3, grassTuft)),
  kind('sand-patch', ['shallows'], 'top', 3, make(4, sandPatch)),
  kind(
    'tubeworm',
    ['shallows'],
    'top',
    1,
    make(3, (v) => tubeworm(v, 'o', 'O', 'y')),
    { sways: true },
  ),

  kind('moss-tuft', ['kelp'], 'top', 4, make(4, mossTuft)),
  kind('holdfast', ['kelp'], 'top', 3, make(3, holdfast)),
  kind(
    'barnacles',
    ['kelp'],
    'top',
    3,
    make(4, (v) => cluster(v, 9, 5, 'Z', 'i')),
  ),
  kind(
    'tubeworm-kelp',
    ['kelp'],
    'top',
    3,
    make(3, (v) => tubeworm(v, 'p', 'P', 'M')),
    { sways: true },
  ),
  kind(
    'sponge',
    ['kelp'],
    'top',
    3,
    make(3, (v) => sponge(v, v % 2 ? 'y' : 'o', 'O')),
  ),
  kind(
    'anemone-kelp',
    ['kelp'],
    'top',
    2,
    make(3, (v) => anemone(v, 'c', 'a')),
    { sways: true },
  ),

  kind('tube-sponge', ['abyss'], 'top', 4, make(3, tubeSponge)),
  kind(
    'mushroom-cyan',
    ['abyss'],
    'top',
    3,
    make(3, (v) => mushroom(v, 'J', 'K', 'L')),
    { glow: CYAN },
  ),
  kind(
    'mushroom-violet',
    ['abyss'],
    'top',
    3,
    make(3, (v) => mushroom(v, 'Q', 'V', 'X')),
    { glow: VIOLET },
  ),
  kind(
    'crystal-cyan',
    ['abyss'],
    'top',
    2,
    make(3, (v) => crystal(v, 'J', 'K', 'L')),
    { glow: CYAN },
  ),
  kind(
    'crystal-violet',
    ['abyss'],
    'top',
    2,
    make(3, (v) => crystal(v, 'Q', 'V', 'X')),
    { glow: VIOLET },
  ),
  kind(
    'pale-fan',
    ['abyss'],
    'top',
    2,
    make(3, (v) => fanCoral(v, 'H', 'I')),
    { sways: true },
  ),

  kind('column', ['lair'], 'top', 3, make(4, column), { rock: true }),
  kind('ruin-piece', ['lair'], 'top', 3, make(2, ruinPiece), { rock: true }),
  kind('rubble', ['lair'], 'top', 3, make(2, rubble), { rock: true }),
  kind(
    'rune-teal',
    ['lair'],
    'top',
    2,
    make(2, (v) => rune(v, 'J', 'K')),
    { rock: true, glow: CYAN },
  ),
  kind(
    'rune-purple',
    ['lair'],
    'top',
    2,
    make(2, (v) => rune(v, 'Q', 'V')),
    { rock: true, glow: VIOLET },
  ),

  kind(
    'barnacles-side',
    ['shallows', 'kelp', 'abyss'],
    'side',
    4,
    make(4, (v) => toWall(cluster(v, 7, 6, 'Z', 'i'))),
  ),
  kind(
    'anemone-side',
    ['shallows', 'kelp'],
    'side',
    3,
    make(3, (v) => toWall(anemone(v, 'o', 'y', 7))),
  ),
  kind(
    'tubeworm-side',
    ['shallows', 'kelp'],
    'side',
    2,
    make(3, (v) => toWall(tubeworm(v, 'p', 'P', 'M'))),
  ),
  kind('moss-streak', ['shallows', 'kelp'], 'side', 3, make(4, mossStreak)),
  kind(
    'sponge-side',
    ['abyss'],
    'side',
    3,
    make(3, (v) => toWall(tubeSponge(v))),
  ),
  kind(
    'mushroom-side',
    ['abyss'],
    'side',
    2,
    make(3, (v) => toWall(mushroom(v, 'J', 'K', 'L'))),
    { glow: CYAN },
  ),
  kind(
    'crystal-side',
    ['abyss'],
    'side',
    2,
    make(3, (v) => toWall(crystal(v, 'Q', 'V', 'X'))),
    { glow: VIOLET },
  ),
  kind(
    'rune-side',
    ['lair'],
    'side',
    3,
    make(2, (v) => runePlate(v, 'Q', 'V')),
    { rock: true, glow: VIOLET },
  ),
  kind(
    'carving-side',
    ['lair'],
    'side',
    3,
    make(2, (v) => toWall(ruinPiece(v))),
    { rock: true },
  ),

  kind(
    'stalactite-shallows',
    ['shallows'],
    'under',
    3,
    make(4, (v) => stalactite(v, 6)),
    { rock: true },
  ),
  kind(
    'algae-strands',
    ['shallows', 'kelp'],
    'under',
    3,
    make(4, (v) => algaeStrands(v, 'G', 'g')),
    { sways: true },
  ),
  kind(
    'hanging-sponge',
    ['shallows', 'kelp'],
    'under',
    2,
    make(3, (v) => hangingSponge(v, 'o', 'O')),
  ),
  kind(
    'stalactite-kelp',
    ['kelp', 'abyss'],
    'under',
    3,
    make(4, (v) => stalactite(v + 5, 7)),
    { rock: true },
  ),
  kind(
    'hanging-mushroom',
    ['abyss'],
    'under',
    2,
    make(3, (v) => hangingMushroom(v, 'J', 'K')),
    { glow: CYAN },
  ),
  kind(
    'hanging-crystal',
    ['abyss'],
    'under',
    2,
    make(3, (v) => hangingCrystal(v, 'Q', 'V', 'X')),
    { glow: VIOLET },
  ),
  kind(
    'hanging-root',
    ['lair'],
    'under',
    3,
    make(3, (v) => hangingRoot(v, true)),
    { rock: true },
  ),
  kind(
    'stalactite-lair',
    ['lair'],
    'under',
    3,
    make(3, (v) => stalactite(v + 2, 6)),
    { rock: true },
  ),
];
