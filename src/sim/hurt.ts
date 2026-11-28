import { ARMOUR_FACTOR, PLAYER } from './config';
import type { GameState } from './types';

export function die(state: GameState): void {
  state.player.hp = 0;
  state.outcome = 'dead';
  state.events.push({ type: 'defeat', pos: { ...state.player.pos } });
}

/** Returns whether the hit landed. */
export function hurtPlayer(state: GameState, amount: number): boolean {
  const p = state.player;
  if (p.invulnerable > 0) return false;
  p.hp -= amount * (p.upgrades.armour ? ARMOUR_FACTOR : 1);
  p.invulnerable = PLAYER.invulnerable;
  state.events.push({ type: 'hurt', pos: { ...p.pos } });
  if (p.hp <= 0) die(state);
  return true;
}
