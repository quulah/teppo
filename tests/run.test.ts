import { describe, expect, it } from 'vitest';
import { TILE } from '../src/sim/config';
import { RECIPES, craft } from '../src/sim/crafting';
import { scoreBreakdown } from '../src/sim/score';
import { createGame, step } from '../src/sim/step';
import type { GameState, Input, World } from '../src/sim/types';
import { tileSolid } from '../src/sim/world';
import { DT, IDLE } from './helpers';

/** Tile distances to the bottom of the lair, by breadth-first search. */
function distanceField(world: World): Int32Array {
  const dist = new Int32Array(world.width * world.height).fill(-1);
  const queue = [[Math.floor(world.width / 2), world.height - 2]];
  dist[queue[0][1] * world.width + queue[0][0]] = 0;
  for (let i = 0; i < queue.length; i++) {
    const [tx, ty] = queue[i];
    for (const [nx, ny] of [
      [tx + 1, ty],
      [tx - 1, ty],
      [tx, ty + 1],
      [tx, ty - 1],
    ]) {
      if (tileSolid(world, nx, ny) || dist[ny * world.width + nx] >= 0) continue;
      dist[ny * world.width + nx] = dist[ty * world.width + tx] + 1;
      queue.push([nx, ny]);
    }
  }
  return dist;
}

/** Swims down the shortest path, then at Teppo; always attacking, crafting and healing. */
function bot(state: GameState, dist: Int32Array): Input {
  const { world, player, teppo } = state;
  let target = teppo.pos;
  if (teppo.state === 'waiting') {
    const tx = Math.floor(player.pos.x / TILE);
    const ty = Math.floor(player.pos.y / TILE);
    let best = [tx, ty];
    for (const [nx, ny] of [
      [tx + 1, ty],
      [tx - 1, ty],
      [tx, ty + 1],
      [tx, ty - 1],
    ]) {
      const d = dist[ny * world.width + nx];
      if (!tileSolid(world, nx, ny) && d < dist[best[1] * world.width + best[0]]) best = [nx, ny];
    }
    target = { x: (best[0] + 0.5) * TILE, y: (best[1] + 0.5) * TILE };
  }
  const axis = (delta: number) => (Math.abs(delta) < 1 ? 0 : delta > 0 ? 1 : -1);
  return {
    moveX: axis(target.x - player.pos.x),
    moveY: axis(target.y - player.pos.y),
    attack: true,
    useSalve: player.hp < 50,
  };
}

describe('full run', () => {
  it.each([1, 2, 3, 4, 5, 6, 7, 8])('bot on seed %i reaches a terminal outcome', (seed) => {
    const state = createGame(seed);
    const dist = distanceField(state.world);
    for (let i = 0; i < 300 * 60 && state.outcome === 'playing'; i++) {
      if (i % 60 === 0) for (const recipe of RECIPES) craft(state, recipe.id);
      step(state, bot(state, dist), DT);
    }
    expect(state.outcome).not.toBe('playing');
    expect(state.player.maxDepth).toBeGreaterThan(300);
    expect(Number.isFinite(scoreBreakdown(state).total)).toBe(true);
  });

  it('an idle diver also ends within five minutes', () => {
    const state = createGame(9);
    for (let i = 0; i < 300 * 60; i++) step(state, IDLE, DT);
    expect(state.outcome).toBe('dead');
  });

  it('a diver camping in an air pocket is ended by Teppo within five minutes', () => {
    const state = createGame(10);
    state.player.pos = { ...state.world.airPockets[0].pos };
    for (let i = 0; i < 300 * 60; i++) step(state, IDLE, DT);
    expect(state.outcome).not.toBe('playing');
    expect(state.teppo.state).not.toBe('waiting');
  });
});
