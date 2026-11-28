import { createGame } from '../src/sim/step';
import type { GameState, Input } from '../src/sim/types';

export const DT = 1 / 60;
export const IDLE: Input = { moveX: 0, moveY: 0, attack: false, useSalve: false, interact: false };

/** A game with no terrain, creatures or nodes, the diver mid-water in the Shallows. */
export function arena(): GameState {
  const state = createGame(1);
  state.world.tiles.fill(0);
  state.world.airPockets = [];
  state.enemies = [];
  state.nodes = [];
  state.player.pos = { x: 240, y: 400 };
  return state;
}

export function setSolid(state: GameState, tx: number, ty: number): void {
  state.world.tiles[ty * state.world.width + tx] = 1;
}
