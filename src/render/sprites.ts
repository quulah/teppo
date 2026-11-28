import { PixGrid, sway } from './pixgrid';

/** Sprite grids face right; the rasteriser mirrors them for left. Characters index PALETTE. */
export const DIVER_SIZE = 14;

/** Two kick frames, swimming right. */
export function diverFrames(): string[][] {
  return [0, 1].map((kick) => {
    const g = new PixGrid(DIVER_SIZE, DIVER_SIZE);
    g.rect(3, 6, 4, 10, 'y');
    g.rect(3, 6, 3, 10, 'Y');
    g.set(4, 5, 'o');
    g.rect(5, 6, 9, 9, 'u');
    g.rect(9, 6, 9, 9, 'U');
    g.line(8, 7, 11, 9 - kick, 'u');
    g.set(11, 9 - kick, 's');
    g.ellipse(7.5, 3, 3, 2.8, 'u');
    g.rect(7, 1, 9, 1, 'U');
    g.rect(8, 2, 10, 4, 'W');
    g.rect(9, 2, 10, 3, 'c');
    if (kick) {
      g.rect(6, 10, 6, 11, 'u');
      g.rect(8, 10, 8, 11, 'u');
      g.rect(4, 12, 6, 12, 'B');
      g.rect(8, 12, 10, 12, 'B');
    } else {
      g.line(6, 10, 4, 11, 'u');
      g.line(8, 10, 10, 11, 'u');
      g.rect(2, 12, 4, 12, 'B');
      g.rect(10, 11, 12, 12, 'B');
    }
    g.outline();
    return g.rows();
  });
}

/** Lamp pixel relative to the diver sprite centre. */
export const DIVER_LAMP = { x: 6, y: -1 };

export const NODES: Record<string, string[]> = {
  shell: ['..kkk..', '.kssSk.', 'kssSssk', 'ksSsSsk', 'kssSssk', '.kSSSk.', '..kkk..'],
  stone: ['..kkk..', '.knnNk.', 'knnnnNk', 'knWnnNk', 'knnnNNk', '.kNNNk.', '..kkk..'],
  kelp: ['...k...', '..kgk..', '.kgGgk.', 'kgGgGgk', '.kgGgk.', '..kGk..', '...k...'],
  scrap: ['..kkk..', '.kOOOk.', 'kOokoOk', 'kOkqkOk', 'kOokoqk', '.kqqqk.', '..kkk..'],
  pearl: ['..kkk..', '.kWwWk.', 'kWwwWWk', 'kwwWWWk', 'kWWWbWk', '.kWbbk.', '..kkk..'],
};

export const JELLYFISH = [
  '...kkkkkk...',
  '..kppppppk..',
  '.kppWWpppPk.',
  '.kpppppppPk.',
  '.kpppppppPk.',
  '.kPPPPPPPPk.',
  '..kkkkkkkk..',
  '.p.p.p.p.p.p',
  'p.p.p.p.p.p.',
  '.p.p.p.p.p.p',
  'p.p.p.p.p.p.',
  '.p.p.p.p.p.p',
];

export const HARPOON = ['.....nn..', 'kWWWWWWnn', '.....nn..'];

export const BOLT = ['..kkk..', '.kmMmk.', 'kmMWMmk', 'kMWWWMk', 'kmMWMmk', '.kmMmk.', '..kkk..'];

export const SALVE = ['..k..', '.kWk.', 'kgggk', 'kgGgk', 'kgGgk', 'kgggk', '.kkk.'];

export const WARD = ['kkkkkkk', 'kcCcCck', 'kcCcCck', 'kCcwcCk', '.kCcCk.', '..kCk..', '...k...'];

/** Lure bulb relative to the anglerfish sprite centre. */
export const LURE = { x: 6, y: -6 };

export function turtleGrid(): string[] {
  const g = new PixGrid(18, 14);
  g.poly(
    [
      [4, 11],
      [8, 11],
      [5, 13.9],
    ],
    'S',
  );
  g.poly(
    [
      [11, 11],
      [14, 11],
      [13, 13.9],
    ],
    'S',
  );
  g.poly(
    [
      [0, 7.5],
      [3, 6.5],
      [3, 8.5],
    ],
    'S',
  );
  g.ellipse(8, 7.5, 7, 5.5, 't');
  g.rect(2, 11, 14, 12, 'T', 't');
  for (let y = 0; y < 12; y++)
    for (let x = 0; x < 16; x++) if ((x + y) % 4 === 0) g.set(x, y, 'T', 't');
  g.ellipse(15, 7, 2.5, 2.2, 'S');
  g.set(16, 6, 'x');
  g.outline();
  return g.rows();
}

export function sharkGrid(): string[] {
  const g = new PixGrid(24, 12);
  g.poly(
    [
      [0, 1],
      [6, 5],
      [5, 7],
    ],
    'D',
  );
  g.poly(
    [
      [0, 11],
      [6, 7],
      [5, 5],
    ],
    'D',
  );
  g.ellipse(13, 6, 9, 3.6, 'd');
  g.ellipse(13, 7.6, 8, 2.2, 'W', 'd');
  g.poly(
    [
      [20, 3],
      [23.5, 6],
      [20, 8.5],
    ],
    'd',
  );
  g.poly(
    [
      [10, 3],
      [13, 0.2],
      [15, 3],
    ],
    'D',
  );
  g.poly(
    [
      [14, 8],
      [17, 11.5],
      [12, 9],
    ],
    'D',
  );
  g.set(19, 5, 'x');
  g.set(15, 4, 'D');
  g.set(15, 6, 'D');
  g.set(21, 7, 'w');
  g.outline();
  return g.rows();
}

export function anglerGrid(): string[] {
  const g = new PixGrid(16, 14);
  g.poly(
    [
      [0, 3],
      [4, 8],
      [0, 13],
    ],
    'q',
  );
  g.ellipse(8.5, 8, 6.5, 5, 'q');
  g.ellipse(8.5, 9.8, 5, 2.8, 'O', 'q');
  g.line(10, 4, 11, 1, 'O');
  g.line(11, 1, 14, 1, 'O');
  g.rect(14, 0, 15, 1, 'y');
  g.set(14, 1, 'Y');
  g.rect(11, 5, 12, 6, 'w');
  g.set(12, 6, 'x');
  g.line(11, 9, 15, 9, 'x');
  g.set(12, 8, 'w');
  g.set(14, 8, 'w');
  g.set(13, 10, 'w');
  g.set(15, 10, 'w');
  g.outline();
  return g.rows();
}

export const TEPPO_SIZE = { w: 40, h: 56 };

export function teppoGrid(): string[] {
  const g = new PixGrid(TEPPO_SIZE.w, TEPPO_SIZE.h);
  const poly = (...p: [number, number][]) => p;

  const tailTop = 36;
  const tailLength = TEPPO_SIZE.h - tailTop;
  for (let y = tailTop; y < TEPPO_SIZE.h; y++) {
    const t = (y - tailTop) / tailLength;
    const half = 9 * (1 - t) + 1;
    const cx = 20 + 6 * t * Math.sin(t * 6);
    g.rect(Math.round(cx - half), y, Math.round(cx + half) - 1, y, 'C');
    g.rect(Math.round(cx - half * 0.35), y, Math.round(cx + half * 0.35) - 1, y, 'c', 'C');
    if (y % 3 === 0) g.set(Math.round(cx - half) + 1, y, 'h', 'C');
  }

  g.poly(poly([12, 12], [4, 7], [7, 17]), 'c');
  g.poly(poly([28, 12], [36, 7], [33, 17]), 'c');
  g.ellipse(20, 30, 10, 12, 'C');
  g.ellipse(20, 31, 6, 9, 'c', 'C');
  for (let y = 18; y < 42; y++)
    for (let x = 8; x < 32; x++) if ((x + y) % 4 === 0) g.set(x, y, 'h', 'C');
  g.line(11, 24, 5, 35, 'C');
  g.line(12, 24, 6, 35, 'C');
  g.line(29, 24, 34, 28, 'C');
  g.line(29, 25, 34, 29, 'C');

  g.ellipse(20, 15, 8, 8, 'C');
  g.ellipse(20, 17, 5, 4, 'c', 'C');
  g.rect(17, 14, 18, 14, 'Y');
  g.rect(22, 14, 23, 14, 'Y');
  g.line(17, 19, 23, 19, 'x');
  g.set(18, 20, 'w');
  g.set(22, 20, 'w');

  g.rect(13, 5, 27, 7, 'y');
  g.poly(poly([13, 5], [15, 1], [17, 5]), 'y');
  g.poly(poly([17, 5], [20, 0], [23, 5]), 'y');
  g.poly(poly([23, 5], [25, 1], [27, 5]), 'y');
  g.set(20, 6, 'm');

  g.line(34, 9, 34, 54, 'O');
  for (let y = 14; y < 54; y += 6) g.set(34, y, 'y');
  g.rect(31, 8, 37, 8, 'c');
  g.line(34, 0, 34, 8, 'c');
  g.line(31, 2, 31, 8, 'c');
  g.line(37, 2, 37, 8, 'c');
  g.set(34, 0, 'w');
  g.set(31, 2, 'w');
  g.set(37, 2, 'w');

  g.outline();
  return g.rows();
}

export const TEPPO_SWAPS = {
  enraged: { C: 'R', c: 'r', h: 'q', m: 'y' },
  stunned: { C: 'N', c: 'n', h: 'k', Y: 'W' },
};

export function jellyfishFrames(): string[][] {
  return [sway(JELLYFISH, 'x', 7, 11, 0), sway(JELLYFISH, 'x', 7, 11, Math.PI)];
}

export function fishFrames(grid: string[], tailColumns: number): string[][] {
  return [sway(grid, 'y', 0, tailColumns, 0), sway(grid, 'y', 0, tailColumns, Math.PI)];
}

export const ALERT_SWAP = { x: 'r' };

export const PEARL_SIZE = 16;

export function pearlGrid(): string[] {
  const g = new PixGrid(PEARL_SIZE, PEARL_SIZE);
  g.ellipse(8, 8, 6.9, 6.9, 'M');
  g.ellipse(7.8, 7.8, 6, 6, 'a');
  g.ellipse(7, 7, 5.2, 5.2, 'W');
  g.ellipse(5.6, 5.4, 2.6, 2.2, 'w');
  g.set(10, 10, 'M', 'W');
  g.set(11, 9, 'a', 'W');
  g.set(9, 11, 'a', 'W');
  g.outline();
  return g.rows();
}

export const CAGE_SIZE = { w: 20, h: 24 };

/** Two idle frames: the murloc rises a pixel and settles. */
export function cageFrames(): string[][] {
  return [0, -1].map((dy) => {
    const g = new PixGrid(CAGE_SIZE.w, CAGE_SIZE.h);
    g.poly(
      [
        [10, 3 + dy],
        [6, 8 + dy],
        [10, 7 + dy],
        [14, 8 + dy],
      ],
      'c',
    );
    g.ellipse(10, 16 + dy, 3.6, 4.6, 'C');
    g.ellipse(10, 17 + dy, 2.2, 3.4, 'c', 'C');
    g.poly(
      [
        [6.5, 15 + dy],
        [3.5, 12 + dy],
        [5.5, 18 + dy],
      ],
      'c',
    );
    g.poly(
      [
        [13.5, 15 + dy],
        [16.5, 12 + dy],
        [14.5, 18 + dy],
      ],
      'c',
    );
    g.ellipse(10, 11 + dy, 4.4, 3.8, 'C');
    g.rect(6, 12 + dy, 6, 13 + dy, 'h', 'C');
    g.rect(14, 12 + dy, 14, 13 + dy, 'h', 'C');
    g.ellipse(8, 10 + dy, 2.2, 2.2, 'y');
    g.ellipse(12, 10 + dy, 2.2, 2.2, 'y');
    g.ellipse(8, 10 + dy, 1.5, 1.5, 'w');
    g.ellipse(12, 10 + dy, 1.5, 1.5, 'w');
    g.set(8, 9 + dy, 'x');
    g.set(12, 9 + dy, 'x');
    g.set(9, 13 + dy, 'x');
    g.set(10, 14 + dy, 'x');
    g.set(11, 13 + dy, 'x');
    g.rect(8, 20, 9, 20, 'c');
    g.rect(11, 20, 12, 20, 'c');
    g.outline();

    g.rect(0, 21, 19, 23, 'N');
    g.rect(0, 21, 19, 21, 'n');
    g.rect(1, 1, 18, 3, 'N');
    g.rect(1, 1, 18, 1, 'n');
    g.rect(9, 0, 10, 0, 'n');
    for (const x of [2, 5, 8, 11, 14, 17]) g.rect(x, 4, x, 20, 'n');
    g.line(0, 3, 1, 12, 'G');
    g.line(1, 3, 2, 10, 'g');
    g.line(1, 12, 4, 17, 'G');
    g.line(18, 4, 17, 9, 'G');
    g.line(18, 9, 14, 19, 'g', 'n');
    return g.rows();
  });
}

export const SQUID_SIZE = { w: 22, h: 14 };

/** Yellow eyes turn red while the squid is engaged. */
export const SQUID_ALERT_SWAP = { y: 'r' };

/** Tentacles lead. Two drift frames with swaying tentacles, then the jet frame: mantle contracted, tentacles bundled. */
export function squidFrames(): string[][] {
  return (['drift', 'drift', 'jet'] as const).map((pose, frame) => {
    const g = new PixGrid(SQUID_SIZE.w, SQUID_SIZE.h);
    const jet = pose === 'jet';
    const cy = 6.5;
    const half = jet ? 2.4 : 3.4;
    const at = (points: [number, number][]) => points.map(([x, y]): [number, number] => [x + 1, y]);

    for (let i = 0; i < 5; i++) {
      const y = cy - 2 + i;
      const wave = jet ? 0 : Math.round(Math.sin(frame * Math.PI + i * 1.3) * 1.5);
      g.line(5, Math.round(y), jet ? 0 : 1, Math.round(y) + wave, i % 2 ? 'P' : 'p');
    }
    g.poly(
      at([
        [13, cy - 3],
        [18, cy - 7],
        [17, cy - 1],
      ]),
      'm',
    );
    g.poly(
      at([
        [13, cy + 3],
        [18, cy + 7],
        [17, cy + 1],
      ]),
      'm',
    );
    g.poly(
      at([
        [7, cy - half],
        [12, cy - half - 0.4],
        [19, cy],
        [12, cy + half + 0.4],
        [7, cy + half],
      ]),
      'P',
    );
    g.poly(
      at([
        [7, cy + 0.5],
        [14, cy + 0.5],
        [19, cy + 0.2],
        [12, cy + half + 0.4],
        [7, cy + half],
      ]),
      'p',
    );
    g.ellipse(9, cy, 3.2, 3.4, 'P');
    for (const [x, y] of [
      [11, cy - 1.5],
      [14, cy - 0.5],
      [13, cy + 1.5],
      [16, cy],
    ])
      g.set(Math.round(x + 1), Math.round(y), 'M');
    for (const y of [4, 7]) {
      g.rect(7, y, 8, y + 1, 'y');
      g.set(7, y + 1, 'x');
    }
    g.outline();
    return g.rows().map((row) => [...row].reverse().join(''));
  });
}

export const INK = ['..PPP..', '.PuuuP.', 'PuUUuuP', 'PuUuuuP', 'PuuuukP', '.PkkkP.', '..PPP..'];

export const KNIFE = ['..kkkkk..', 'OOkWWWWWk', '..kkkkk..'];
