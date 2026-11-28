import type { ScoreEntry } from './scores';
import type { ScoreBreakdown } from './sim/types';

/** UI state owned by main and read by the renderer. */
export type Screen =
  | { kind: 'title'; board: ScoreEntry[] }
  | { kind: 'playing' }
  | { kind: 'paused' }
  | { kind: 'crafting'; selection: number }
  /** Key help drawn over `from`, which is restored untouched on close. */
  | { kind: 'help'; from: Exclude<Screen, { kind: 'help' }> }
  | {
      kind: 'score';
      breakdown: ScoreBreakdown;
      board: ScoreEntry[];
      /** True while the player is typing a name for the board. */
      entering: boolean;
      name: string;
      /** Index in `board` of the run just finished, once saved. */
      rank: number | null;
      /** A test run: not recorded on the board. */
      cheated?: boolean;
    };
