import { describe, expect, it } from 'vitest';
import { ADVANCE, GLYPHS, GLYPH_H, GLYPH_W, textWidth } from '../src/render/font';
import { clock } from '../src/render/ui';

describe('font', () => {
  it('has a full 3x5 bitmap for every glyph', () => {
    for (const [ch, bits] of Object.entries(GLYPHS)) {
      expect(bits, ch).toHaveLength(GLYPH_W * GLYPH_H);
      expect(bits, ch).toMatch(/^[01]+$/);
    }
  });

  it('covers letters, digits and the punctuation the screens use', () => {
    for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,:!?-+/%><_()=')
      expect(GLYPHS[ch]).toBeDefined();
  });

  it('measures text', () => {
    expect(textWidth('')).toBe(0);
    expect(textWidth('AB')).toBe(2 * ADVANCE - 1);
    expect(textWidth('AB', 2)).toBe((2 * ADVANCE - 1) * 2);
  });
});

describe('clock', () => {
  it('formats minutes and seconds', () => {
    expect(clock(0)).toBe('0:00');
    expect(clock(240)).toBe('4:00');
    expect(clock(65.9)).toBe('1:05');
  });
});
