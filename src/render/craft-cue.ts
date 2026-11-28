import { RECIPE_COSTS } from '../sim/config';
import { RECIPES, canCraft } from '../sim/crafting';
import type { GameState, RecipeId, Resource } from '../sim/types';

/** One-time upgrades only: salve and bolts are repeatable and would pulse all run. */
const UPGRADES: RecipeId[] = RECIPES.map((r) => r.id).filter(
  (id) => id !== 'salve' && id !== 'bolts',
);

/** What the diver holds plus what is still uncollected in the sea. */
export function available(state: GameState, kind: Resource): number {
  let total = state.player.inventory[kind];
  for (const node of state.nodes) if (node.kind === kind) total++;
  return total;
}

export interface CraftCue {
  /** Tracks which affordable upgrades the player has seen in the crafting menu. */
  update(state: GameState, menuOpen: boolean): void;
  /** Upgrades affordable and not yet seen in the menu. */
  pulsing(state: GameState): RecipeId[];
  /** Ingredients of the pulsing upgrades. */
  ingredients(state: GameState): Set<Resource>;
}

/** Presentation memory, not game state: it resets when a new run's state object arrives. */
export function createCraftCue(): CraftCue {
  let seen: GameState | null = null;
  const noticed = new Set<RecipeId>();
  const pulsing = (state: GameState) =>
    UPGRADES.filter((id) => canCraft(state, id) && !noticed.has(id));
  return {
    update(state, menuOpen) {
      if (state !== seen) noticed.clear();
      seen = state;
      for (const id of UPGRADES) {
        if (!canCraft(state, id)) noticed.delete(id);
        else if (menuOpen) noticed.add(id);
      }
    },
    pulsing,
    ingredients(state) {
      const kinds = new Set<Resource>();
      for (const id of pulsing(state))
        for (const kind of Object.keys(RECIPE_COSTS[id]) as Resource[]) kinds.add(kind);
      return kinds;
    },
  };
}
