import { RECIPE_COSTS, TANK_BONUS, WARD_CHARGES } from './config';
import type { GameState, RecipeId, Resource } from './types';

export const RECIPES: { id: RecipeId; name: string; effect: string }[] = [
  { id: 'harpoon', name: 'Harpoon gun', effect: 'Ranged attack' },
  { id: 'armour', name: 'Shell armour', effect: 'Less damage taken' },
  { id: 'tank', name: 'Air tank', effect: 'More oxygen, refilled' },
  { id: 'lamp', name: 'Dive lamp', effect: 'Larger light' },
  { id: 'ward', name: 'Tide ward', effect: "Breaks Teppo's drag x3" },
  { id: 'salve', name: 'Kelp salve', effect: 'Heals when used (Q)' },
];

export function isOwned(state: GameState, id: RecipeId): boolean {
  return id !== 'salve' && state.player.upgrades[id];
}

export function canCraft(state: GameState, id: RecipeId): boolean {
  if (isOwned(state, id)) return false;
  const costs = Object.entries(RECIPE_COSTS[id]) as [Resource, number][];
  return costs.every(([resource, amount]) => state.player.inventory[resource] >= amount);
}

export function craft(state: GameState, id: RecipeId): boolean {
  if (!canCraft(state, id)) return false;
  const p = state.player;
  for (const [resource, amount] of Object.entries(RECIPE_COSTS[id]) as [Resource, number][])
    p.inventory[resource] -= amount;
  if (id === 'salve') p.salves++;
  else p.upgrades[id] = true;
  if (id === 'tank') {
    p.oxygenMax += TANK_BONUS;
    p.oxygen = p.oxygenMax;
  }
  if (id === 'ward') p.wardCharges = WARD_CHARGES;
  state.events.push({ type: 'craft', recipe: id });
  return true;
}
