import { describe, expect, it } from 'vitest';
import { TILE, WORLD, ZONES } from '../src/sim/config';
import { RECIPES, craft } from '../src/sim/crafting';
import { scoreBreakdown } from '../src/sim/score';
import { createGame, step } from '../src/sim/step';
import type { GameState, Input, Vec, World } from '../src/sim/types';
import { tileSolid } from '../src/sim/world';
import { DT, IDLE } from './helpers';

/** Tile distances to a goal tile, by breadth-first search. */
function distanceField(world: World, goal: Vec): Int32Array {
  const dist = new Int32Array(world.width * world.height).fill(-1);
  const queue = [[Math.floor(goal.x / TILE), Math.floor(goal.y / TILE)]];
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

interface Route {
  lair: Int32Array;
  pockets: Int32Array[];
  /** Index of the air pocket being visited to refill, if any. */
  visiting: number | null;
}

function planRoute(world: World): Route {
  const lair = { x: (world.width / 2) * TILE, y: (world.height - 2) * TILE };
  return {
    lair: distanceField(world, lair),
    pockets: world.airPockets.map((a) => distanceField(world, a.pos)),
    visiting: null,
  };
}

/**
 * Swims down the shortest path, then at Teppo; always attacking, crafting and healing.
 * Detours to the nearest air pocket whenever oxygen runs low.
 */
function bot(state: GameState, route: Route): Input {
  const { world, player, teppo } = state;
  const here = Math.floor(player.pos.y / TILE) * world.width + Math.floor(player.pos.x / TILE);
  if (route.visiting === null && player.oxygen < 45) {
    let best = -1;
    world.airPockets.forEach((a, i) => {
      const usable = player.upgrades.lamp || a.pos.y < WORLD.gateDepth;
      if (usable && (best < 0 || route.pockets[i][here] < route.pockets[best][here])) best = i;
    });
    if (best >= 0) route.visiting = best;
  }
  if (route.visiting !== null && player.oxygen >= player.oxygenMax * 0.95) route.visiting = null;
  const dist = route.visiting === null ? route.lair : route.pockets[route.visiting];

  let target = teppo.state === 'gone' ? state.lair.pearl.pos : teppo.pos;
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
    interact: false,
  };
}

describe('full run', () => {
  it.each([1, 2, 3, 4, 5, 6, 7, 8])('bot on seed %i reaches a terminal outcome', (seed) => {
    const state = createGame(seed);
    const route = planRoute(state.world);
    for (let i = 0; i < 600 * 60 && state.outcome === 'playing'; i++) {
      if (i % 60 === 0) {
        // The lamp goes first: the tank would otherwise take the scrap the gate needs.
        craft(state, 'lamp');
        for (const recipe of RECIPES) craft(state, recipe.id);
      }
      step(state, bot(state, route), DT);
    }
    expect(state.outcome).not.toBe('playing');
    expect(state.player.maxDepth).toBeGreaterThan(300);
    expect(Number.isFinite(scoreBreakdown(state).total)).toBe(true);
  });

  it.each([1, 2, 3])('after Teppo retreats the bot swims to the pearl on seed %i', (seed) => {
    const state = createGame(seed);
    const route = planRoute(state.world);
    state.player.upgrades.lamp = true;
    state.player.pos = { x: state.world.lair.cage.x, y: ZONES[3].top + 20 };
    state.teppo.state = 'gone';
    for (let i = 0; i < 60 * 60 && state.outcome === 'playing'; i++)
      step(state, bot(state, route), DT);
    expect(state.outcome).toBe('pearl');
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
