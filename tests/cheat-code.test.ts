import { describe, expect, it } from 'vitest';
import { TEST_CODE, createCodeMatcher } from '../src/cheat';

type RawGlob = (patterns: string[], options: object) => Record<string, string>;
const rawFiles = (import.meta as unknown as { glob: RawGlob }).glob(
  ['../src/render/**/*.ts', '../README.md'],
  { query: '?raw', import: 'default', eager: true },
);

function feedAll(matcher: ReturnType<typeof createCodeMatcher>, keys: string[]): string[] {
  return keys.map((key) => matcher.feed(key));
}

describe('code matcher', () => {
  it('completes on the full code', () => {
    const results = feedAll(createCodeMatcher(TEST_CODE), [...TEST_CODE]);
    expect(results.slice(0, -1).every((r) => r === 'progress')).toBe(true);
    expect(results.at(-1)).toBe('done');
  });

  it('is case-insensitive', () => {
    expect(feedAll(createCodeMatcher(TEST_CODE), [...TEST_CODE.toLowerCase()]).at(-1)).toBe('done');
  });

  it('ignores modifier keys without cancelling', () => {
    const m = createCodeMatcher(TEST_CODE);
    const keys = ['Shift', '+', 'Shift', 'T', 'CapsLock', ...'EPPOISBEST'];
    const results = feedAll(m, keys);
    expect(results.at(-1)).toBe('done');
    expect(results.filter((r) => r === 'cancel')).toEqual([]);
  });

  it('cancels on a wrong key and can start over', () => {
    const m = createCodeMatcher(TEST_CODE);
    expect(feedAll(m, ['+', 'T', 'x'])).toEqual(['progress', 'progress', 'cancel']);
    expect(feedAll(m, [...TEST_CODE]).at(-1)).toBe('done');
  });

  it('ignores other keys while idle', () => {
    const m = createCodeMatcher(TEST_CODE);
    expect(feedAll(m, ['e', 'p', 'Enter', 'T'])).toEqual([
      'ignored',
      'ignored',
      'ignored',
      'ignored',
    ]);
  });

  it('reset drops a partial entry', () => {
    const m = createCodeMatcher(TEST_CODE);
    m.feed('+');
    m.reset();
    expect(m.feed('T')).toBe('ignored');
  });
});

describe('code secrecy', () => {
  it('appears nowhere in src/render or the README', () => {
    const entries = Object.entries(rawFiles);
    expect(entries.length).toBeGreaterThan(1);
    for (const [path, text] of entries)
      expect(text.toLowerCase(), path).not.toContain('teppoisbest');
  });
});
