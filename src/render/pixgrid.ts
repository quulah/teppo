/** Mutable character canvas for building sprite grids in code. '.' is empty. */
export class PixGrid {
  readonly cells: string[][];

  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.cells = Array.from({ length: h }, () => Array<string>(w).fill('.'));
  }

  static from(rows: string[]): PixGrid {
    const g = new PixGrid(rows[0].length, rows.length);
    rows.forEach((row, y) => [...row].forEach((c, x) => (g.cells[y][x] = c)));
    return g;
  }

  get(x: number, y: number): string {
    return this.cells[y]?.[x] ?? '.';
  }

  /** With `only`, overwrites just cells currently holding one of those characters. */
  set(x: number, y: number, c: string, only?: string): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    if (only === undefined || only.includes(this.cells[y][x])) this.cells[y][x] = c;
  }

  rect(x0: number, y0: number, x1: number, y1: number, c: string, only?: string): void {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, c, only);
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, c: string, only?: string): void {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.set(x, y, c, only);
      }
  }

  /** Even-odd fill, sampled at pixel centres. */
  poly(points: [number, number][], c: string, only?: string): void {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const px = x + 0.5;
        const py = y + 0.5;
        let inside = false;
        for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
          const [xi, yi] = points[i];
          const [xj, yj] = points[j];
          if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi)
            inside = !inside;
        }
        if (inside) this.set(x, y, c, only);
      }
  }

  line(x0: number, y0: number, x1: number, y1: number, c: string, only?: string): void {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++)
      this.set(
        Math.round(x0 + ((x1 - x0) * i) / steps),
        Math.round(y0 + ((y1 - y0) * i) / steps),
        c,
        only,
      );
  }

  /** Wraps every shape in a one-pixel outline. */
  outline(c = 'k'): void {
    const marks: [number, number][] = [];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++)
        if (
          this.cells[y][x] === '.' &&
          (this.get(x + 1, y) !== '.' ||
            this.get(x - 1, y) !== '.' ||
            this.get(x, y + 1) !== '.' ||
            this.get(x, y - 1) !== '.')
        )
          marks.push([x, y]);
    for (const [x, y] of marks) this.cells[y][x] = c;
  }

  rows(): string[] {
    return this.cells.map((row) => row.join(''));
  }
}

/** Shifts rows from..to sideways (axis 'x') or columns from..to downwards (axis 'y') by a sine of `phase`. */
export function sway(
  grid: string[],
  axis: 'x' | 'y',
  from: number,
  to: number,
  phase: number,
): string[] {
  const h = grid.length;
  const w = grid[0].length;
  const out = Array.from({ length: h }, () => Array<string>(w).fill('.'));
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = grid[y][x];
      if (c === '.') continue;
      const index = axis === 'x' ? y : x;
      const shift = index >= from && index <= to ? Math.round(Math.sin(phase + index * 0.9)) : 0;
      const nx = axis === 'x' ? x + shift : x;
      const ny = axis === 'y' ? y + shift : y;
      if (nx >= 0 && ny >= 0 && nx < w && ny < h) out[ny][nx] = c;
    }
  return out.map((row) => row.join(''));
}
