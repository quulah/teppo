import { SCORE } from './config';
import type { GameState, ScoreBreakdown } from './types';

export function scoreBreakdown(state: GameState): ScoreBreakdown {
  const won = state.outcome === 'victory';
  const { treasure, kills } = state.stats;
  const depth = Math.floor(state.player.maxDepth * SCORE.depthPerPixel);
  const boss = won ? SCORE.boss : 0;
  const health = won ? Math.floor(state.player.hp * SCORE.perHealth) : 0;
  const speed = won ? Math.floor(Math.max(0, SCORE.parTime - state.time) * SCORE.perSecond) : 0;
  return {
    treasure,
    kills,
    depth,
    boss,
    health,
    speed,
    total: treasure + kills + depth + boss + health + speed,
  };
}
