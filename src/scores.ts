import type { Outcome } from './sim/types';

export interface ScoreEntry {
  name: string;
  score: number;
  outcome: Exclude<Outcome, 'playing'>;
  date: string;
}

const SCORES_KEY = 'teppo.scores.v1';
const NAME_KEY = 'teppo.name';
export const BOARD_SIZE = 10;
export const NAME_MAX = 10;

// Used when localStorage is missing or refuses access; lasts for the page session.
const memory = new Map<string, string>();
// Keys whose latest write failed: memory is newer than whatever storage still holds.
const stale = new Set<string>();

function read(key: string): string | null {
  if (stale.has(key)) return memory.get(key) ?? null;
  try {
    return localStorage.getItem(key) ?? memory.get(key) ?? null;
  } catch {
    return memory.get(key) ?? null;
  }
}

function write(key: string, value: string): void {
  memory.set(key, value);
  try {
    localStorage.setItem(key, value);
    stale.delete(key);
  } catch {
    stale.add(key);
  }
}

function isName(value: unknown): value is string {
  return typeof value === 'string' && value.length >= 1 && value.length <= NAME_MAX;
}

function isEntry(value: unknown): value is ScoreEntry {
  if (typeof value !== 'object' || value === null) return false;
  const e = value as Record<string, unknown>;
  return (
    isName(e.name) &&
    typeof e.score === 'number' &&
    Number.isFinite(e.score) &&
    e.score >= 0 &&
    (e.outcome === 'dead' ||
      e.outcome === 'dragged' ||
      e.outcome === 'pearl' ||
      e.outcome === 'friend') &&
    typeof e.date === 'string'
  );
}

function rank(entries: ScoreEntry[]): ScoreEntry[] {
  return [...entries].sort((a, b) => b.score - a.score).slice(0, BOARD_SIZE);
}

export function loadScores(): ScoreEntry[] {
  try {
    const data: unknown = JSON.parse(read(SCORES_KEY) ?? '[]');
    if (!Array.isArray(data)) return [];
    return rank(
      data
        .filter(isEntry)
        .map(({ name, score, outcome, date }) => ({ name, score, outcome, date })),
    );
  } catch {
    return [];
  }
}

export function qualifies(board: ScoreEntry[], score: number): boolean {
  return board.length < BOARD_SIZE || score > board[board.length - 1].score;
}

/** Saves the entry and returns the new board; the entry itself is in it if it ranked. */
export function addScore(entry: ScoreEntry): ScoreEntry[] {
  const board = rank([...loadScores(), entry]);
  write(SCORES_KEY, JSON.stringify(board));
  return board;
}

export function loadName(): string {
  const name = read(NAME_KEY);
  return isName(name) ? name : '';
}

export function saveName(name: string): void {
  write(NAME_KEY, name);
}
