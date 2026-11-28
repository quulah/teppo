export const GLYPH_W = 3;
export const GLYPH_H = 5;
export const ADVANCE = GLYPH_W + 1;

/** 3x5 glyphs, five rows of three bits each, row-major. Lowercase draws as uppercase. */
export const GLYPHS: Record<string, string> = {
  A: '010101111101101',
  B: '110101110101110',
  C: '011100100100011',
  D: '110101101101110',
  E: '111100110100111',
  F: '111100110100100',
  G: '011100101101011',
  H: '101101111101101',
  I: '111010010010111',
  J: '001001001101010',
  K: '101101110101101',
  L: '100100100100111',
  M: '101111111101101',
  N: '110101101101101',
  O: '010101101101010',
  P: '110101110100100',
  Q: '010101101111011',
  R: '110101110101101',
  S: '011100010001110',
  T: '111010010010010',
  U: '101101101101111',
  V: '101101101101010',
  W: '101101111111101',
  X: '101101010101101',
  Y: '101101010010010',
  Z: '111001010100111',
  '0': '111101101101111',
  '1': '010110010010111',
  '2': '110001010100111',
  '3': '110001010001110',
  '4': '101101111001001',
  '5': '111100110001110',
  '6': '011100111101111',
  '7': '111001010010010',
  '8': '111101111101111',
  '9': '111101111001110',
  '.': '000000000000010',
  ',': '000000000010100',
  ':': '000010000010000',
  '!': '010010010000010',
  '?': '110001010000010',
  '-': '000000111000000',
  '+': '000010111010000',
  '/': '001001010100100',
  '%': '101001010100101',
  '>': '100010001010100',
  '<': '001010100010001',
  _: '000000000000111',
  "'": '010010000000000',
  '(': '010100100100010',
  ')': '010001001001010',
  '=': '000111000111000',
};

const ORDER = Object.keys(GLYPHS);
const INDEX = new Map(ORDER.map((ch, i) => [ch, i]));
const FALLBACK = INDEX.get('?')!;

export function textWidth(value: string, scale = 1): number {
  return value.length === 0 ? 0 : (value.length * ADVANCE - 1) * scale;
}

export interface Font {
  draw(
    ctx: CanvasRenderingContext2D,
    value: string,
    x: number,
    y: number,
    colour: string,
    scale?: number,
  ): void;
  /** Draws with the text's right edge at `x`. */
  drawRight(
    ctx: CanvasRenderingContext2D,
    value: string,
    x: number,
    y: number,
    colour: string,
    scale?: number,
  ): void;
  drawCentred(
    ctx: CanvasRenderingContext2D,
    value: string,
    centre: number,
    y: number,
    colour: string,
    scale?: number,
  ): void;
}

export function createFont(): Font {
  const atlases = new Map<string, HTMLCanvasElement>();

  const atlas = (colour: string) => {
    let canvas = atlases.get(colour);
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.width = ORDER.length * GLYPH_W;
      canvas.height = GLYPH_H;
      const g = canvas.getContext('2d')!;
      g.fillStyle = colour;
      ORDER.forEach((ch, i) => {
        const bits = GLYPHS[ch];
        for (let n = 0; n < bits.length; n++)
          if (bits[n] === '1')
            g.fillRect(i * GLYPH_W + (n % GLYPH_W), Math.floor(n / GLYPH_W), 1, 1);
      });
      atlases.set(colour, canvas);
    }
    return canvas;
  };

  const draw: Font['draw'] = (ctx, value, x, y, colour, scale = 1) => {
    const sheet = atlas(colour);
    const px = Math.round(x);
    const py = Math.round(y);
    for (let i = 0; i < value.length; i++) {
      const ch = value[i].toUpperCase();
      if (ch === ' ') continue;
      const index = INDEX.get(ch) ?? FALLBACK;
      ctx.drawImage(
        sheet,
        index * GLYPH_W,
        0,
        GLYPH_W,
        GLYPH_H,
        px + i * ADVANCE * scale,
        py,
        GLYPH_W * scale,
        GLYPH_H * scale,
      );
    }
  };

  return {
    draw,
    drawRight: (ctx, value, x, y, colour, scale = 1) =>
      draw(ctx, value, x - textWidth(value, scale), y, colour, scale),
    drawCentred: (ctx, value, centre, y, colour, scale = 1) =>
      draw(ctx, value, centre - textWidth(value, scale) / 2, y, colour, scale),
  };
}
