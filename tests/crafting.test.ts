import { describe, expect, it } from 'vitest';
import { AMMO, PLAYER, RECIPE_COSTS, SCORE } from '../src/sim/config';
import { RECIPES, canCraft, craft, isOwned } from '../src/sim/crafting';
import { scoreBreakdown } from '../src/sim/score';
import { step } from '../src/sim/step';
import type { GameState, RecipeId } from '../src/sim/types';
import { DT, IDLE, arena } from './helpers';

function afford(state: GameState, id: RecipeId): void {
  Object.assign(state.player.inventory, RECIPE_COSTS[id]);
}

const EMPTY = { shell: 0, stone: 0, kelp: 0, scrap: 0, pearl: 0 };

describe('crafting', () => {
  it('lists the seven recipes', () => {
    expect(RECIPES.map((r) => r.id)).toEqual([
      'harpoon',
      'armour',
      'tank',
      'lamp',
      'ward',
      'salve',
      'bolts',
    ]);
  });

  it('describes every recipe without naming Teppo', () => {
    for (const r of RECIPES) {
      expect(r.usage.length).toBeGreaterThan(0);
      expect(`${r.name} ${r.effect} ${r.usage}`).not.toMatch(/teppo|drag/i);
    }
    expect(RECIPES[0].effect).toBe('SPACE FIRES HARPOONS');
    expect(RECIPES[4].effect).toBe('WARDS OFF THE DEEP X3');
  });

  it.each(['harpoon', 'armour', 'tank', 'lamp', 'ward'] as const)(
    'crafts %s once, consuming its cost',
    (id) => {
      const state = arena();
      afford(state, id);
      expect(canCraft(state, id)).toBe(true);
      expect(craft(state, id)).toBe(true);
      expect(state.player.inventory).toEqual(EMPTY);
      expect(state.player.upgrades[id]).toBe(true);
      expect(state.events).toContainEqual({ type: 'craft', recipe: id });

      afford(state, id);
      expect(craft(state, id)).toBe(false);
      expect(state.player.inventory).not.toEqual(EMPTY);
    },
  );

  it('refuses a recipe the diver cannot afford', () => {
    const state = arena();
    state.player.inventory.stone = 1;
    state.player.inventory.kelp = 1;
    expect(craft(state, 'harpoon')).toBe(false);
    expect(state.player.inventory).toEqual({ ...EMPTY, stone: 1, kelp: 1 });
    expect(state.player.upgrades.harpoon).toBe(false);
  });

  it('costs what the design says', () => {
    expect(RECIPE_COSTS).toEqual({
      harpoon: { stone: 2, kelp: 1 },
      armour: { shell: 4, kelp: 1 },
      tank: { scrap: 3, shell: 2 },
      lamp: { scrap: 2, pearl: 1 },
      ward: { pearl: 3, stone: 2 },
      salve: { kelp: 2 },
      bolts: { stone: 1, kelp: 1 },
    });
  });

  it('starts the diver with one salve', () => {
    expect(arena().player.salves).toBe(1);
  });

  it('applies the air tank and tide ward effects', () => {
    const state = arena();
    state.player.oxygen = 10;
    afford(state, 'tank');
    craft(state, 'tank');
    expect(state.player.oxygenMax).toBe(PLAYER.oxygen + 60);
    expect(state.player.oxygen).toBe(state.player.oxygenMax);
    afford(state, 'ward');
    craft(state, 'ward');
    expect(state.player.wardCharges).toBe(3);
  });

  it('makes the harpoon gun fire projectiles', () => {
    const state = arena();
    afford(state, 'harpoon');
    craft(state, 'harpoon');
    step(state, { ...IDLE, attack: true }, DT);
    expect(state.projectiles).toHaveLength(1);
  });

  describe('harpoon bolts', () => {
    function gunned() {
      const state = arena();
      afford(state, 'harpoon');
      craft(state, 'harpoon');
      state.player.inventory = { ...EMPTY };
      return state;
    }

    it('come with the gun', () => {
      expect(gunned().player.ammo).toBe(AMMO.gunStart);
    });

    it('cannot be crafted without the gun', () => {
      const state = arena();
      afford(state, 'bolts');
      expect(canCraft(state, 'bolts')).toBe(false);
      expect(craft(state, 'bolts')).toBe(false);
      expect(state.player.ammo).toBe(0);
    });

    it('are crafted repeatedly, five at a time', () => {
      const state = gunned();
      for (let n = 1; n <= 2; n++) {
        afford(state, 'bolts');
        expect(canCraft(state, 'bolts')).toBe(true);
        expect(craft(state, 'bolts')).toBe(true);
        expect(state.player.ammo).toBe(AMMO.gunStart + n * AMMO.bolts);
        expect(state.player.inventory).toEqual(EMPTY);
      }
      expect(state.events).toContainEqual({ type: 'craft', recipe: 'bolts' });
    });

    it('stop at the cap', () => {
      const state = gunned();
      state.player.ammo = AMMO.cap - 2;
      afford(state, 'bolts');
      expect(craft(state, 'bolts')).toBe(true);
      expect(state.player.ammo).toBe(AMMO.cap);
      afford(state, 'bolts');
      expect(canCraft(state, 'bolts')).toBe(false);
      expect(craft(state, 'bolts')).toBe(false);
      expect(state.player.inventory).not.toEqual(EMPTY);
    });

    it('are never owned', () => {
      const state = gunned();
      expect(isOwned(state, 'bolts')).toBe(false);
    });

    it('have their own text', () => {
      const bolts = RECIPES.find((r) => r.id === 'bolts')!;
      expect(bolts).toMatchObject({
        name: 'Harpoon bolts',
        effect: 'X5 BOLTS FOR THE HARPOON',
        usage: 'BOLTS READY - 5 MORE FOR THE HARPOON',
      });
    });
  });

  it('crafts salves repeatedly and uses one with Q below full health', () => {
    const state = arena();
    state.player.inventory.kelp = 4;
    expect(craft(state, 'salve')).toBe(true);
    expect(craft(state, 'salve')).toBe(true);
    expect(craft(state, 'salve')).toBe(false);
    expect(state.player.salves).toBe(3);

    step(state, { ...IDLE, useSalve: true }, DT);
    expect(state.player.salves).toBe(3);

    state.player.hp = 50;
    step(state, { ...IDLE, useSalve: true }, DT);
    expect(state.player.salves).toBe(2);
    expect(state.player.hp).toBe(85);
    step(state, { ...IDLE, useSalve: true }, DT);
    expect(state.player.hp).toBe(PLAYER.hp);
  });
});

describe('score', () => {
  it('sums treasure, kills and depth for a lost run', () => {
    const state = arena();
    state.stats = { treasure: 230, kills: 400, deeds: 0 };
    state.player.maxDepth = 1234.9;
    state.outcome = 'dead';
    expect(scoreBreakdown(state)).toEqual({
      treasure: 230,
      kills: 400,
      deeds: 0,
      depth: 1234,
      boss: 0,
      health: 0,
      speed: 0,
      ending: 0,
      total: 1864,
    });
  });

  it('totals every row, deeds included', () => {
    const state = arena();
    state.stats = { treasure: 230, kills: 400, deeds: 110 };
    state.player.maxDepth = 2300;
    state.player.hp = 40;
    state.time = 200;
    state.teppo.state = 'gone';
    state.outcome = 'pearl';
    const { total, ...rows } = scoreBreakdown(state);
    expect(rows.deeds).toBe(110);
    expect(total).toBe(Object.values(rows).reduce((a, b) => a + b, 0));
  });

  it('rewards upgrades and consumables, and failed crafts nothing', () => {
    const state = arena();
    expect(craft(state, 'harpoon')).toBe(false);
    expect(state.stats.deeds).toBe(0);
    for (const id of ['harpoon', 'armour', 'tank', 'lamp', 'ward'] as const) {
      const before = state.stats.deeds;
      afford(state, id);
      craft(state, id);
      expect(state.stats.deeds - before).toBe(SCORE.deeds.upgrade);
    }
    const before = state.stats.deeds;
    afford(state, 'harpoon');
    craft(state, 'harpoon');
    expect(state.stats.deeds).toBe(before);
    for (const id of ['salve', 'bolts'] as const) {
      const prior = state.stats.deeds;
      afford(state, id);
      craft(state, id);
      expect(state.stats.deeds - prior).toBe(SCORE.deeds.consumable);
    }
  });

  it('adds health, speed and ending bonuses on a win only, and the boss bonus once Teppo is gone', () => {
    const state = arena();
    state.stats = { treasure: 230, kills: 400, deeds: 0 };
    state.player.maxDepth = 2300;
    state.player.hp = 40;
    state.time = 200;
    state.teppo.state = 'gone';
    const lost = scoreBreakdown({ ...state, outcome: 'dragged' });
    expect(lost.boss).toBe(SCORE.boss);
    expect(lost.health + lost.speed + lost.ending).toBe(0);

    state.outcome = 'pearl';
    const won = scoreBreakdown(state);
    expect(won.health).toBe(400);
    expect(won.speed).toBe(2000);
    expect(won.ending).toBe(SCORE.ending.pearl);
    expect(won.total).toBe(230 + 400 + 2300 + 5000 + 400 + 2000 + 10000);

    state.outcome = 'friend';
    const friend = scoreBreakdown(state);
    expect(friend.ending).toBe(SCORE.ending.friend);
    expect(won.total).toBeGreaterThan(friend.total);
    expect(friend.total).toBeGreaterThan(lost.total);

    state.time = 400;
    expect(scoreBreakdown(state).speed).toBe(0);
  });
});
