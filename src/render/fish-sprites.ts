import { PixGrid } from './pixgrid';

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

export const MANTA_SIZE = { w: 36, h: 16 };

/** Two wing positions, swimming right. */
export function mantaFrames(): string[][] {
  return [0, 1].map((up) => {
    const g = new PixGrid(MANTA_SIZE.w, MANTA_SIZE.h);
    const tip = up ? 2 : 0;
    g.line(0, 8, 9, 8, '1');
    g.poly(
      [
        [34, 8],
        [26, 4],
        [14, 1 + tip],
        [6, tip],
        [11, 5],
        [15, 7],
        [15, 9],
        [11, 11],
        [6, 15 - tip],
        [14, 14 - tip],
        [26, 12],
      ],
      '1',
    );
    g.ellipse(23, 8, 7, 2, '2');
    g.rect(31, 5, 33, 6, '1');
    g.rect(31, 10, 33, 11, '1');
    g.set(29, 6, '4');
    g.set(29, 10, '4');
    return g.rows();
  });
}

export const MANTA_SWAPS = [
  { '1': 'u', '2': 'U', '4': 'w' },
  { '1': 'G', '2': 'g', '4': 'w' },
];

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
