import { SCORE } from './config';
import type { GameState, ScoreBreakdown } from './types';

export function scoreBreakdown(state: GameState): ScoreBreakdown {
  const { outcome } = state;
  const won = outcome === 'pearl' || outcome === 'friend';
  const { treasure, kills, deeds } = state.stats;
  const depth = Math.floor(state.player.maxDepth * SCORE.depthPerPixel);
  const boss = state.teppo.state === 'gone' ? SCORE.boss : 0;
  const health = won ? Math.floor(state.player.hp * SCORE.perHealth) : 0;
  const speed = won ? Math.floor(Math.max(0, SCORE.parTime - state.time) * SCORE.perSecond) : 0;
  const ending = won ? SCORE.ending[outcome] : 0;
  return {
    treasure,
    kills,
    deeds,
    depth,
    boss,
    health,
    speed,
    ending,
    total: treasure + kills + deeds + depth + boss + health + speed + ending,
  };
}
