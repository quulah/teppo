import { PixGrid, sway } from './pixgrid';

/** Sprite grids face right; the rasteriser mirrors them for left. Characters index PALETTE. */
export const DIVER_SIZE = { w: 16, h: 10 };

export const DIVER_KICK_FRAMES = 3;

/** Swimming right, head on the right, tank on the back (top). Flippers sweep up, level, down. Outlined after rotation. */
export function diverFrames(): string[][] {
  return Array.from({ length: DIVER_KICK_FRAMES }, (_, kick) => {
    const g = new PixGrid(DIVER_SIZE.w, DIVER_SIZE.h);
    const sweep = kick - 1;
    const tip = 5 + sweep * 2;
    g.line(4, 5, 2, tip, 'U');
    g.line(4, 6, 2, tip + 1, 'u');
    g.rect(0, tip - 1, 2, tip + 1, 'o');
    g.rect(0, tip - 1, 1, tip - 1, 'y');
    g.rect(3, 3, 10, 6, 'u');
    g.rect(4, 6, 10, 6, 'U');
    g.rect(5, 1, 8, 2, 'y');
    g.rect(5, 1, 8, 1, 'Y');
    g.set(9, 2, 'o');
    g.set(4, 2, 'n');
    g.line(9, 6, 13, 8, 'u');
    g.set(14, 8, 's');
    g.ellipse(12.5, 4.5, 2.6, 2.6, 'u');
    g.rect(13, 3, 15, 5, 'W');
    g.rect(14, 3, 15, 4, 'c');
    g.rect(11, 2, 12, 2, 'U');
    return g.rows();
  });
}

/** Lamp pixel relative to the diver sprite centre, swimming right and level. */
export const DIVER_LAMP = { x: 6, y: -1 };

/** Lamp offset from the diver's centre once pitched clockwise by `pitch` and mirrored for `facing`. */
export function diverLamp(facing: number, pitch: number): { x: number; y: number } {
  const cos = Math.cos(pitch);
  const sin = Math.sin(pitch);
  return {
    x: facing * (DIVER_LAMP.x * cos - DIVER_LAMP.y * sin),
    y: DIVER_LAMP.x * sin + DIVER_LAMP.y * cos,
  };
}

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

/** HUD icon; the projectile is SPEAR. */
export const HARPOON = ['.....nn..', 'kWWWWWWnn', '.....nn..'];

/** Pointing right, outlined after rotation. The tip carries a glint. */
export function spearGrid(): string[] {
  const g = new PixGrid(13, 5);
  g.line(0, 2, 9, 2, 'W');
  g.set(0, 1, 'O');
  g.set(0, 3, 'O');
  g.set(1, 1, 'O');
  g.set(1, 3, 'O');
  g.poly(
    [
      [8, 0],
      [8, 5],
      [13, 2.5],
    ],
    'n',
  );
  g.set(10, 2, 'w');
  g.set(11, 2, 'w');
  return g.rows();
}

export const BOLT = ['..kkk..', '.kmMmk.', 'kmMWMmk', 'kMWWWMk', 'kmMWMmk', '.kmMmk.', '..kkk..'];

/** Teppo's thrown trident pointing right, outlined after rotation; `c`/`C` swap to magenta when enraged. */
export function teppoSpearGrid(): string[] {
  const g = new PixGrid(15, 7);
  g.line(0, 3, 11, 3, 'O');
  for (let x = 2; x < 11; x += 3) g.set(x, 3, 'y');
  g.set(0, 2, 'C');
  g.set(0, 4, 'C');
  g.set(1, 2, 'C');
  g.set(1, 4, 'C');
  g.line(11, 1, 11, 5, 'c');
  g.line(11, 1, 14, 1, 'c');
  g.line(11, 5, 14, 5, 'c');
  g.line(12, 3, 14, 3, 'c');
  g.set(14, 1, 'w');
  g.set(14, 3, 'w');
  g.set(14, 5, 'w');
  return g.rows();
}

export const SALVE = ['..k..', '.kWk.', 'kgggk', 'kgGgk', 'kgGgk', 'kgggk', '.kkk.'];

export const WARD = ['kkkkkkk', 'kcCcCck', 'kcCcCck', 'kCcwcCk', '.kCcCk.', '..kCk..', '...k...'];

/** Lure bulb relative to the anglerfish sprite centre. */
export const LURE = { x: 6, y: -6 };

export const TURTLE_SIZE = { w: 22, h: 14 };
/** Front flipper stroke: raised forward, level, swept down and back. */
export const TURTLE_STROKE_FRAMES = 3;
/** Frame index of the level flipper, held while idle. */
export const TURTLE_LEVEL_FRAME = 1;

/** Alert tint: shell and skin towards orange-brown, a red eye. */
export const TURTLE_ALERT_SWAP = {
  t: 'O',
  T: 'q',
  A: 'o',
  S: 'O',
  g: 'o',
  x: 'r',
};

/** Front flipper tip per stroke frame. */
const FLIPPER_TIPS: [number, number][] = [
  [20.5, 11],
  [18.5, 13],
  [9.5, 13.9],
];

/** Rear flipper tip per stroke frame, a step out of phase. */
const REAR_TIPS: [number, number][] = [
  [2.5, 12],
  [5, 13.5],
  [1.5, 10.5],
];

/** One side-view sea turtle facing right, unoutlined (the rotation step outlines it). `stroke` picks the front flipper pose; `open` drops the lower beak. */
export function turtleGrid(stroke = TURTLE_LEVEL_FRAME, open = false): string[] {
  const g = new PixGrid(TURTLE_SIZE.w, TURTLE_SIZE.h);
  // Stub tail.
  g.line(0, 9, 3, 8, 'S');
  g.set(1, 10, 'S');
  // Neck and head, slightly lower than the dome.
  g.rect(15, 5, 17, 8, 'S');
  g.ellipse(18.6, 5.9, 2.7, 2.1, 'S');
  g.rect(19, 7, 21, 7, 'y');
  if (open) {
    g.rect(19, 8, 21, 8, 'k');
    g.rect(19, 9, 20, 9, 'y');
  } else g.rect(19, 8, 21, 8, 'y');
  g.set(21, 6, 'y');
  g.set(18, 5, 'W');
  g.set(19, 5, 'x');
  g.set(17, 7, 'T', 'S');
  // Domed carapace: flat underside at row 8, high back.
  g.ellipse(9.5, 8.5, 7.6, 6.6, 't');
  g.rect(0, 9, 21, 13, '.', 't');
  g.rect(2, 8, 17, 8, 'A', 't');
  // Plate markings: two seams down, one across, and highlights on the middle plates.
  g.line(7, 3, 7, 7, 'T', 't');
  g.line(12, 3, 12, 7, 'T', 't');
  g.line(4, 5, 15, 5, 'T', 't');
  g.set(9, 3, 'T', 't');
  g.set(10, 3, 'T', 't');
  g.set(9, 4, 'g');
  g.set(10, 4, 'g');
  g.set(5, 6, 'g');
  g.set(14, 6, 'g');
  // Plastron: pale underside below the rim.
  g.rect(4, 9, 15, 9, '4');
  // Rear flipper, then the large paddle-shaped front flipper over the shell edge.
  const [rx, ry] = REAR_TIPS[(stroke + 1) % 3];
  g.poly(
    [
      [3, 9.2],
      [6.5, 9.2],
      [rx + 2, ry],
      [rx - 1.5, ry],
    ],
    'S',
  );
  const [tx, ty] = FLIPPER_TIPS[stroke];
  g.poly(
    [
      [11, 9.2],
      [14.5, 9.2],
      [tx + 2, ty - 0.5],
      [tx - 2, ty + 0.5],
    ],
    'S',
  );
  g.line(13, 10, Math.round(tx - 1), Math.round(ty), 'T', 'S');
  return g.rows();
}

/** Three stroke frames, closed or with the beak open. */
export function turtleFrames(open = false): string[][] {
  return Array.from({ length: TURTLE_STROKE_FRAMES }, (_, stroke) => turtleGrid(stroke, open));
}

/** `outlined: false` leaves the outline to the rotation step; `open` swings the lower jaw down on a row of teeth. */
export function sharkGrid(outlined = true, open = false): string[] {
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
  if (open) {
    g.rect(16, 0, 23, 11, '.');
    g.poly(
      [
        [15, 4],
        [18, 1.2],
        [23.6, 3],
        [23.6, 5],
        [15, 6],
      ],
      'd',
    );
    g.poly(
      [
        [15, 5.6],
        [23.6, 4.8],
        [23.6, 9.4],
        [15, 8],
      ],
      'R',
    );
    g.poly(
      [
        [15, 7.6],
        [23.6, 9],
        [22.5, 11.8],
        [15, 9.6],
      ],
      'W',
    );
    g.set(18, 2, 'x');
    for (let x = 17; x < 24; x += 2)
      for (let y = 0; y < 11; y++) {
        if (g.get(x, y) === 'R' && g.get(x, y - 1) === 'd') g.set(x, y, 'w');
        if (g.get(x, y) === 'R' && g.get(x, y + 1) === 'W') g.set(x, y, 'w');
      }
  } else g.set(21, 7, 'w');
  if (outlined) g.outline();
  return g.rows();
}

/** Frames 0-1 swim with the mouth shut, frames 2-3 with it open. */
export const SHARK_OPEN_FRAME = 2;

export function sharkFrames(): string[][] {
  return [...fishFrames(sharkGrid(false), 5), ...fishFrames(sharkGrid(false, true), 5)];
}

/** Frames 0-1 swim with the mouth shut, frames 2-3 with the jaw dropped for the windup and lunge. */
export const ANGLER_OPEN_FRAME = 2;

export function anglerFrames(): string[][] {
  return [...fishFrames(anglerGrid(false), 3), ...fishFrames(anglerGrid(true), 3)];
}

export function anglerGrid(open = false): string[] {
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
  g.set(12, 8, 'w');
  g.set(14, 8, 'w');
  if (open) {
    // Jaw dropped two pixels: a dark gape with the lower teeth further down.
    g.rect(11, 9, 15, 11, 'x');
    g.set(13, 12, 'w');
    g.set(15, 12, 'w');
    g.rect(12, 12, 15, 12, 'q', '.');
  } else {
    g.line(11, 9, 15, 9, 'x');
    g.set(13, 10, 'w');
    g.set(15, 10, 'w');
  }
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

export const SQUID_SIZE = { w: 26, h: 16 };

/** Yellow eyes turn red while the squid is engaged. */
export const SQUID_ALERT_SWAP = { y: 'r' };

/** Frames 0-3 are the jet pulse (relaxed, contracting, contracted, expanding); frames 4-5 are the idle tentacle wave. */
export const SQUID_JET_FRAMES = 4;
export const SQUID_IDLE_FRAMES = 2;

/** Mantle tip points right, tentacles trail left. Outlined after rotation. */
export function squidFrames(): string[][] {
  const contraction = [0, 0.5, 1, 0.5];
  const frames: { squeeze: number; wave: number; phase: number }[] = [
    ...contraction.map((squeeze) => ({ squeeze, wave: 0.6, phase: 0 })),
    { squeeze: 0, wave: 2, phase: 0 },
    { squeeze: 0, wave: 2, phase: Math.PI },
  ];
  return frames.map(({ squeeze, wave, phase }) => {
    const g = new PixGrid(SQUID_SIZE.w, SQUID_SIZE.h);
    const cy = SQUID_SIZE.h / 2;
    const half = 3.6 - 1.4 * squeeze;
    const fin = 4 - 2.5 * squeeze;
    const tail = (row: number, reach: number, colour: string): number => {
      let y = row;
      for (let x = reach; x <= 9; x++) {
        y = row + Math.round(wave * Math.sin(phase + x * 0.7 + row) * ((9 - x) / 8));
        g.set(x, y, colour);
      }
      return y;
    };

    for (const row of [4, 5, 10, 11]) tail(row, 4 + (row % 2), row % 2 ? 'p' : 'P');
    for (const row of [6, 9]) {
      const end = tail(row, 1, 'p');
      g.rect(0, end, 1, end + 1, 'm');
    }
    for (const side of [-1, 1]) {
      g.poly(
        [
          [16, cy + side * (half - 0.5)],
          [23, cy + side * (half + fin)],
          [22.5, cy + side * 1],
        ],
        'm',
      );
    }
    g.poly(
      [
        [11, cy - half],
        [16, cy - half - 0.5],
        [25.5, cy],
        [16, cy + half + 0.5],
        [11, cy + half],
      ],
      'P',
    );
    g.poly(
      [
        [11.5, cy - half + 1.2],
        [16, cy - half + 0.7],
        [23, cy],
        [16, cy + half - 0.7],
        [11.5, cy + half - 1.2],
      ],
      'p',
    );
    g.ellipse(9.5, cy, 3, 3.6, 'P');
    for (const [x, y] of [
      [13, cy - 1.5],
      [16, cy + 1],
      [19, cy - 0.5],
      [14, cy + 1.8],
    ])
      g.set(Math.round(x), Math.round(y), 'M');
    for (const row of [4, 10]) {
      g.rect(8, row, 10, row + 1, 'y');
      g.set(10, row + (row < cy ? 1 : 0), 'x');
    }
    return g.rows();
  });
}

export const KNIFE = ['..kkkkk..', 'OOkWWWWWk', '..kkkkk..'];
