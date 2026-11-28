import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ScoreEntry } from '../src/scores';

const KEY = 'teppo.scores.v1';

function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

/** Fresh module per test, so the in-memory fallback starts empty. */
async function load(storage: unknown) {
  vi.resetModules();
  vi.stubGlobal('localStorage', storage);
  return import('../src/scores');
}

const entry = (name: string, score: number): ScoreEntry => ({
  name,
  score,
  outcome: 'dead',
  date: '2026-01-01',
});

afterEach(() => vi.unstubAllGlobals());

describe('score store', () => {
  it('starts empty and persists entries sorted by score', async () => {
    const storage = fakeStorage();
    const scores = await load(storage);
    expect(scores.loadScores()).toEqual([]);
    scores.addScore(entry('low', 10));
    scores.addScore(entry('high', 30));
    expect(scores.addScore(entry('mid', 20)).map((e) => e.name)).toEqual(['high', 'mid', 'low']);

    const reloaded = await load(storage);
    expect(reloaded.loadScores().map((e) => e.score)).toEqual([30, 20, 10]);
  });

  it('keeps only the ten best and says whether a score qualifies', async () => {
    const scores = await load(fakeStorage());
    for (let i = 1; i <= 10; i++) {
      expect(scores.qualifies(scores.loadScores(), 0)).toBe(true);
      scores.addScore(entry(`p${i}`, i * 100));
    }
    const full = scores.loadScores();
    expect(scores.qualifies(full, 100)).toBe(false);
    expect(scores.qualifies(full, 101)).toBe(true);
    const board = scores.addScore(entry('new', 550));
    expect(board).toHaveLength(10);
    expect(board.map((e) => e.name)).not.toContain('p1');
    expect(board[5].name).toBe('new');
  });

  it('treats corrupt data as an empty board and overwrites it on save', async () => {
    for (const corrupt of ['{not json', '"text"', '{"a":1}', 'null']) {
      const storage = fakeStorage({ [KEY]: corrupt });
      const scores = await load(storage);
      expect(scores.loadScores()).toEqual([]);
      scores.addScore(entry('ok', 5));
      expect(JSON.parse(storage.data.get(KEY)!)).toEqual([entry('ok', 5)]);
    }
  });

  it('drops invalid entries field by field', async () => {
    const stored = [
      entry('good', 50),
      { ...entry('extra', 40), junk: true },
      entry('', 1),
      entry('elevenchars', 1),
      { ...entry('nan', 1), score: 'lots' },
      { ...entry('neg', 1), score: -5 },
      { ...entry('odd', 1), outcome: 'playing' },
      { ...entry('nodate', 1), date: 7 },
      null,
      42,
    ];
    const scores = await load(fakeStorage({ [KEY]: JSON.stringify(stored) }));
    expect(scores.loadScores()).toEqual([entry('good', 50), entry('extra', 40)]);
  });

  it('accepts the pearl and friend outcomes and drops the retired victory one', async () => {
    const stored = [
      { ...entry('pearl', 50), outcome: 'pearl' },
      { ...entry('friend', 40), outcome: 'friend' },
      { ...entry('old', 30), outcome: 'victory' },
    ];
    const scores = await load(fakeStorage({ [KEY]: JSON.stringify(stored) }));
    expect(scores.loadScores().map((e) => e.name)).toEqual(['pearl', 'friend']);
  });

  it('falls back to memory when storage is blocked or missing', async () => {
    const blocked = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
    };
    for (const storage of [blocked, undefined]) {
      const scores = await load(storage);
      expect(scores.loadScores()).toEqual([]);
      expect(scores.addScore(entry('mem', 7))).toEqual([entry('mem', 7)]);
      expect(scores.loadScores()).toEqual([entry('mem', 7)]);
      scores.saveName('Aino');
      expect(scores.loadName()).toBe('Aino');
    }
  });

  it('prefers the newer memory copy when a write fails over an older stored board', async () => {
    const storage = {
      ...fakeStorage({ [KEY]: JSON.stringify([entry('old', 5)]) }),
      setItem: () => {
        throw new Error('quota');
      },
    };
    const scores = await load(storage);
    scores.addScore(entry('new', 50));
    expect(scores.loadScores().map((e) => e.name)).toEqual(['new', 'old']);
  });

  it('remembers the last name and ignores an invalid stored one', async () => {
    const scores = await load(fakeStorage({ 'teppo.name': 'waytoolongname' }));
    expect(scores.loadName()).toBe('');
    scores.saveName('Teppo');
    expect(scores.loadName()).toBe('Teppo');
  });
});
