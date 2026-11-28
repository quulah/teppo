import { AMMO, PLAYER, TANK_BONUS, TILE, WARD_CHARGES, WORLD } from './config';
import { reachable, tileSolid } from './world';
import type { GameState, Resource, Upgrade, Vec, World } from './types';

const MIN_SALVES = 5;
const MIN_RESOURCE = 20;
const ABOVE_GATE = 24;

/** Centre of a free tile near the channel in the deepest swimmable row above the gate. */
function spotAboveGate(world: World): Vec {
  const seen = reachable(world, world.start);
  for (let ty = Math.floor((WORLD.gateDepth - ABOVE_GATE) / TILE); ty >= 0; ty--) {
    const open: number[] = [];
    for (let tx = 0; tx < world.width; tx++)
      if (seen[ty * world.width + tx] && !tileSolid(world, tx, ty)) open.push(tx);
    if (open.length === 0) continue;
    const mid = open.reduce((a, b) => a + b, 0) / open.length;
    const tx = open.reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a));
    return { x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 };
  }
  return { ...world.start };
}

/** Test loadout: every upgrade, ample materials, full vitals, and the diver parked above the gate. */
export function applyCheat(state: GameState): void {
  const p = state.player;
  for (const id of Object.keys(p.upgrades) as Upgrade[]) {
    if (id === 'tank' && !p.upgrades.tank) p.oxygenMax += TANK_BONUS;
    p.upgrades[id] = true;
  }
  p.wardCharges = WARD_CHARGES;
  p.ammo = AMMO.cap;
  p.salves = Math.max(p.salves, MIN_SALVES);
  for (const resource of Object.keys(p.inventory) as Resource[])
    p.inventory[resource] = Math.max(p.inventory[resource], MIN_RESOURCE);
  p.hp = PLAYER.hp;
  p.oxygen = p.oxygenMax;
  p.pos = spotAboveGate(state.world);
  p.vel = { x: 0, y: 0 };
  p.maxDepth = Math.max(p.maxDepth, p.pos.y);
  p.invulnerable = 0;
  state.cheated = true;
}
