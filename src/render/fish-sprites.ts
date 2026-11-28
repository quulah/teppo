import { PixGrid } from './pixgrid';
import { rotateGrid } from './rotate';

/** Small-fish grids use '1' body, '2' belly, '3' tail, '4' eye and '5' glowing dot; swaps map them to palette keys. */
export function smallFishFrames(): string[][] {
  return [0, 1].map((flap) => [
    '...111..',
    flap ? '3.111141' : '..111141',
    flap ? '33111111' : '3.111111',
    flap ? '3.222221' : '..222251',
    '...222..',
  ]);
}

export const FISH_SWAPS: Record<string, Record<string, string>[]> = {
  shallows: [
    { '1': 'y', '2': 'Y', '3': 'o', '4': 'x', '5': 'o' },
    { '1': 'o', '2': 'Y', '3': 'y', '4': 'x', '5': 'y' },
    { '1': 'b', '2': 'a', '3': 'B', '4': 'x', '5': 'a' },
  ],
  kelp: [
    { '1': 'd', '2': 'W', '3': 'D', '4': 'x', '5': 'W' },
    { '1': 'g', '2': 'Y', '3': 'G', '4': 'x', '5': 'Y' },
    { '1': 'O', '2': 'o', '3': 'q', '4': 'x', '5': 'o' },
  ],
  abyss: [
    { '1': 'a', '2': 'W', '3': 'd', '4': 'x', '5': 'Y' },
    { '1': 'c', '2': 'a', '3': 'C', '4': 'x', '5': 'Y' },
  ],
};

/**
 * Big-fish grids use '1' flank, '2' belly, '3' fins, '4' eye, '5' marking, '6' highlight and '7' gill line;
 * swaps map them to palette keys. Three tail positions, swimming right.
 */
const TAIL_WAG = [-2, 0, 2];

type Marking = 'scales' | 'spots';

function stoutFish(marking: Marking): string[][] {
  return TAIL_WAG.map((wag) => {
    const g = new PixGrid(30, 16);
    g.poly(
      [
        [7, 7],
        [7, 11],
        [1, 13 + wag],
        [3, 9 + wag / 2],
        [1, 4 + wag],
      ],
      '3',
    );
    g.ellipse(16, 9, 12.5, 6.5, '1');
    g.ellipse(16, 12, 10, 3, '2', '1');
    g.poly(
      [
        [9, 4],
        [11, 0.5],
        [21, 0.5],
        [24, 5],
      ],
      '3',
    );
    g.poly(
      [
        [13, 14],
        [14, 16],
        [20, 16],
        [21, 13.5],
      ],
      '3',
    );
    for (let y = 4; y < 13; y++)
      for (let x = 7; x < 21; x++) {
        const on = marking === 'scales' ? (x + y) % 3 === 0 : (x * 7 + y * 13) % 11 === 0;
        if (on) g.set(x, y, '5', '12');
      }
    g.line(21, 5, 21, 13, '7', '125');
    g.poly(
      [
        [18, 9],
        [15, 13],
        [20, 12.5],
      ],
      '3',
    );
    g.rect(27, 8, 28, 10, '6', '1');
    g.ellipse(25, 7, 1.6, 1.6, '6');
    g.set(25, 7, '4');
    return g.rows();
  });
}

function tallFish(): string[][] {
  return TAIL_WAG.map((wag) => {
    const g = new PixGrid(26, 16);
    g.poly(
      [
        [6, 7],
        [6, 9],
        [1, 11 + wag],
        [2, 8 + wag / 2],
        [1, 5 + wag],
      ],
      '3',
    );
    g.poly(
      [
        [9, 3],
        [6, 0],
        [2, 0],
        [8, 6],
      ],
      '3',
    );
    g.poly(
      [
        [9, 13],
        [6, 16],
        [2, 16],
        [8, 10],
      ],
      '3',
    );
    g.ellipse(15, 8, 8.5, 7, '1');
    g.ellipse(15, 11.5, 6, 2.5, '2', '1');
    for (const x of [11, 15]) g.rect(x, 2, x + 1, 14, '5', '12');
    g.line(19, 3, 19, 13, '7', '125');
    g.poly(
      [
        [17, 8],
        [13, 12],
        [17, 12.5],
      ],
      '3',
    );
    g.ellipse(21, 7, 1.7, 1.7, '6');
    g.set(21, 7, '4');
    g.set(23, 9, '6', '1');
    return g.rows();
  });
}

function slimFish(): string[][] {
  return TAIL_WAG.map((wag) => {
    const g = new PixGrid(30, 14);
    g.poly(
      [
        [7, 6],
        [7, 8],
        [0, 12.5 + wag],
        [3, 7 + wag / 2],
        [0, 1.5 + wag],
      ],
      '3',
    );
    g.ellipse(16, 7, 13, 4.8, '1');
    g.poly(
      [
        [28, 5.6],
        [30, 7],
        [28, 8.4],
      ],
      '1',
    );
    g.rect(4, 2, 28, 4, '5', '1');
    g.ellipse(16, 9.5, 11, 2.2, '2', '1');
    g.line(7, 6, 27, 6, '7', '1');
    g.poly(
      [
        [12, 3],
        [14, 0],
        [19, 2.5],
      ],
      '3',
    );
    g.poly(
      [
        [13, 11],
        [15, 13.5],
        [19, 11],
      ],
      '3',
    );
    g.line(21, 3, 21, 10, '7', '12567');
    g.poly(
      [
        [18, 7],
        [15, 10],
        [20, 9.5],
      ],
      '3',
    );
    g.ellipse(24, 6, 1.5, 1.5, '6');
    g.set(24, 6, '4');
    return g.rows();
  });
}

interface BigFish {
  frames: () => string[][];
  swap: Record<string, string>;
}

/** Species per zone, chosen by index; the abyss ghost fish is separate. */
export const BIG_FISH: Record<'shallows' | 'kelp', BigFish[]> = {
  shallows: [
    {
      frames: () => stoutFish('scales'),
      swap: { '1': 'c', '2': 'M', '3': 'm', '4': 'x', '5': 'C', '6': 'w', '7': 'R' },
    },
    {
      frames: tallFish,
      swap: { '1': 'y', '2': 'Y', '3': 'o', '4': 'x', '5': 'B', '6': 'w', '7': 'O' },
    },
  ],
  kelp: [
    {
      frames: () => stoutFish('spots'),
      swap: { '1': 'O', '2': 'Y', '3': 'o', '4': 'x', '5': 'q', '6': 'w', '7': 'q' },
    },
    {
      frames: slimFish,
      swap: { '1': 'd', '2': 'W', '3': 'G', '4': 'x', '5': 'G', '6': 'w', '7': 'g' },
    },
  ],
};

/** How many big-fish species a zone has; the abyss has the one ghost fish. */
export function bigSpeciesCount(zone: string): number {
  return zone in BIG_FISH ? BIG_FISH[zone as keyof typeof BIG_FISH].length : 1;
}

export const TILT_STEP = (12 * Math.PI) / 180;
export const TILT_STEPS = 5;

/** Each frame rotated to -2..+2 TILT_STEPs (nose down positive) and outlined; index 2 is level. */
export function tiltedFrames(frames: string[][]): string[][][] {
  return Array.from({ length: TILT_STEPS }, (_, i) =>
    frames.map((rows) => {
      const g = PixGrid.from(rotateGrid(rows, (i - (TILT_STEPS - 1) / 2) * TILT_STEP));
      g.outline();
      return g.rows();
    }),
  );
}

/** Index into `tiltedFrames` for a pitch in radians. */
export function tiltIndex(pitch: number): number {
  const half = (TILT_STEPS - 1) / 2;
  return Math.max(0, Math.min(TILT_STEPS - 1, Math.round(pitch / TILT_STEP) + half));
}

export const GHOST_SIZE = { w: 36, h: 18 };

/** Translucent deep-sea fish with a thin lure; drawn faint. */
export function ghostFrames(): string[][] {
  return [0, 1].map((flap) => {
    const g = new PixGrid(GHOST_SIZE.w, GHOST_SIZE.h);
    g.poly(
      [
        [0, 4 + flap],
        [9, 9],
        [0, 14 - flap],
      ],
      '1',
    );
    g.ellipse(19, 10, 12, 5.5, '1');
    g.ellipse(19, 12, 10, 2.5, '2', '1');
    g.poly(
      [
        [14, 5],
        [19, 1],
        [23, 5],
      ],
      '1',
    );
    g.line(26, 6, 29, 2, '1');
    g.line(29, 2, 33, 2, '1');
    g.set(33, 2, '5');
    g.set(28, 8, '4');
    g.set(29, 8, '4');
    g.line(27, 12, 30, 12, '3');
    return g.rows();
  });
}

export const GHOST_SWAP = { '1': 'a', '2': 'W', '3': 'w', '4': 'x', '5': 'Y' };
