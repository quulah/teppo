import { describe, expect, it } from 'vitest';
import { available, createCraftCue } from '../src/render/craft-cue';
import { RECIPE_COSTS } from '../src/sim/config';
import { craft } from '../src/sim/crafting';
import { createGame } from '../src/sim/step';
import type { GameState, RecipeId } from '../src/sim/types';
import { arena } from './helpers';

function afford(state: GameState, id: RecipeId): void {
  Object.assign(state.player.inventory, RECIPE_COSTS[id]);
}

const sorted = (set: Set<string>) => [...set].sort();

describe('craft cue', () => {
  it('pulses the ingredients of an affordable upgrade', () => {
    const state = arena();
    const cue = createCraftCue();
    cue.update(state, false);
    expect(cue.pulsing(state)).toEqual([]);
    afford(state, 'harpoon');
    cue.update(state, false);
    expect(cue.pulsing(state)).toEqual(['harpoon']);
    expect(sorted(cue.ingredients(state))).toEqual(['kelp', 'stone']);
  });

  it('stops once the menu has been open', () => {
    const state = arena();
    const cue = createCraftCue();
    afford(state, 'harpoon');
    cue.update(state, true);
    cue.update(state, false);
    expect(cue.pulsing(state)).toEqual([]);
    expect(cue.ingredients(state).size).toBe(0);
  });

  it('pulses only the newly affordable upgrade after an acknowledgement', () => {
    const state = arena();
    const cue = createCraftCue();
    afford(state, 'harpoon');
    cue.update(state, true);
    state.player.inventory.scrap = 2;
    state.player.inventory.pearl = 1;
    cue.update(state, false);
    expect(cue.pulsing(state)).toEqual(['lamp']);
    expect(sorted(cue.ingredients(state))).toEqual(['pearl', 'scrap']);
  });

  it('cues again after the cost is spent and regained', () => {
    const state = arena();
    const cue = createCraftCue();
    afford(state, 'harpoon');
    cue.update(state, true);
    state.player.inventory.stone = 0;
    cue.update(state, false);
    afford(state, 'harpoon');
    cue.update(state, false);
    expect(cue.pulsing(state)).toEqual(['harpoon']);
  });

  it('never cues salve or bolts, or an owned upgrade', () => {
    const state = arena();
    const cue = createCraftCue();
    state.player.inventory.kelp = 5;
    state.player.inventory.stone = 1;
    cue.update(state, false);
    expect(cue.pulsing(state)).toEqual([]);
    state.player.upgrades.harpoon = true;
    afford(state, 'harpoon');
    cue.update(state, false);
    expect(cue.pulsing(state)).toEqual([]);
  });

  it('forgets the noticed set on a new run', () => {
    const first = arena();
    const cue = createCraftCue();
    afford(first, 'harpoon');
    cue.update(first, true);
    const second = arena();
    afford(second, 'harpoon');
    cue.update(second, false);
    expect(cue.pulsing(second)).toEqual(['harpoon']);
  });
});

describe('available', () => {
  it('starts as the map total and is unchanged by collecting', () => {
    const state = createGame(1);
    const total = state.nodes.filter((n) => n.kind === 'shell').length;
    expect(total).toBeGreaterThan(0);
    expect(available(state, 'shell')).toBe(total);
    state.nodes.splice(
      state.nodes.findIndex((n) => n.kind === 'shell'),
      1,
    );
    state.player.inventory.shell++;
    expect(available(state, 'shell')).toBe(total);
  });

  it('drops by the cost when crafting', () => {
    const state = arena();
    state.nodes = [{ kind: 'shell', pos: { x: 0, y: 0 } }];
    state.player.inventory.shell = 4;
    state.player.inventory.kelp = 1;
    expect(available(state, 'shell')).toBe(5);
    expect(craft(state, 'armour')).toBe(true);
    expect(available(state, 'shell')).toBe(1);
    expect(available(state, 'kelp')).toBe(0);
  });
});
