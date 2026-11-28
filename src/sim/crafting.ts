import { AMMO, RECIPE_COSTS, SCORE, TANK_BONUS, WARD_CHARGES } from './config';
import type { GameState, RecipeId, Resource } from './types';

/** `usage` is the craft-ready notice and menu hint. */
export const RECIPES: { id: RecipeId; name: string; effect: string; usage: string }[] = [
  {
    id: 'harpoon',
    name: 'Harpoon gun',
    effect: 'SPACE FIRES HARPOONS',
    usage: 'HARPOON READY - SPACE TO FIRE, AIM BY SWIMMING',
  },
  {
    id: 'armour',
    name: 'Shell armour',
    effect: 'Less damage taken',
    usage: 'ARMOUR ON - LESS DAMAGE',
  },
  {
    id: 'tank',
    name: 'Air tank',
    effect: 'More oxygen, refilled',
    usage: 'AIR TANK FITTED - MORE OXYGEN',
  },
  { id: 'lamp', name: 'Dive lamp', effect: 'Larger light', usage: 'DIVE LAMP LIT - BIGGER LIGHT' },
  {
    id: 'ward',
    name: 'Tide ward',
    effect: 'WARDS OFF THE DEEP X3',
    usage: 'WARD READY - IT WILL PROTECT YOU',
  },
  {
    id: 'salve',
    name: 'Kelp salve',
    effect: 'Heals when used (Q)',
    usage: 'SALVE READY - PRESS Q TO USE',
  },
  {
    id: 'bolts',
    name: 'Harpoon bolts',
    effect: 'X5 BOLTS FOR THE HARPOON',
    usage: 'BOLTS READY - 5 MORE FOR THE HARPOON',
  },
];

export function isOwned(state: GameState, id: RecipeId): boolean {
  return id !== 'salve' && id !== 'bolts' && state.player.upgrades[id];
}

export function canCraft(state: GameState, id: RecipeId): boolean {
  if (isOwned(state, id)) return false;
  if (id === 'bolts' && (!state.player.upgrades.harpoon || state.player.ammo >= AMMO.cap))
    return false;
  const costs = Object.entries(RECIPE_COSTS[id]) as [Resource, number][];
  return costs.every(([resource, amount]) => state.player.inventory[resource] >= amount);
}

export function craft(state: GameState, id: RecipeId): boolean {
  if (!canCraft(state, id)) return false;
  const p = state.player;
  for (const [resource, amount] of Object.entries(RECIPE_COSTS[id]) as [Resource, number][])
    p.inventory[resource] -= amount;
  if (id === 'salve') p.salves++;
  else if (id === 'bolts') p.ammo = Math.min(AMMO.cap, p.ammo + AMMO.bolts);
  else p.upgrades[id] = true;
  const consumable = id === 'salve' || id === 'bolts';
  state.stats.deeds += consumable ? SCORE.deeds.consumable : SCORE.deeds.upgrade;
  if (id === 'harpoon') p.ammo += AMMO.gunStart;
  if (id === 'tank') {
    p.oxygenMax += TANK_BONUS;
    p.oxygen = p.oxygenMax;
  }
  if (id === 'ward') p.wardCharges = WARD_CHARGES;
  state.events.push({ type: 'craft', recipe: id });
  return true;
}
