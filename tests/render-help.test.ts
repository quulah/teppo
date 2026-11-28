import { describe, expect, it } from 'vitest';
import { ATTACK_NOTE, HELP_KEYS, HELP_TIPS } from '../src/render/help';
import { GLYPHS, textWidth } from '../src/render/font';
import { WIDTH } from '../src/render/view';

const lines = [...HELP_KEYS.flat(), ATTACK_NOTE, ...HELP_TIPS.map((tip) => `- ${tip}`)];

describe('help text', () => {
  it('lists every key', () => {
    const keys = HELP_KEYS.map(([key]) => key);
    expect(keys).toEqual(['WASD/ARROWS', 'SPACE', 'E', 'Q', 'F', 'P/ESC', 'M', 'H']);
  });

  it('does not name Teppo or explain the interact key', () => {
    const text = lines.join(' ');
    expect(text).not.toMatch(/TEPPO/i);
    expect(HELP_KEYS.find(([key]) => key === 'F')?.[1]).toBe('INTERACT (HOLD)');
  });

  it('tips the bolts without naming the rope', () => {
    expect(HELP_TIPS).toContain('CRAFT BOLTS FOR THE HARPOON GUN');
    expect(lines.join(' ')).not.toMatch(/ROPE|TETHER/i);
  });

  it('only uses glyphs the font has, and fits the panel', () => {
    for (const line of lines)
      for (const ch of line.toUpperCase()) if (ch !== ' ') expect(GLYPHS[ch], ch).toBeDefined();
    for (const line of lines) expect(92 + textWidth(line)).toBeLessThan(WIDTH - 12);
  });
});
