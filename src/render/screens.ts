import type { ScoreEntry } from '../scores';
import type { Screen } from '../screen';
import { AMMO, RECIPE_COSTS } from '../sim/config';
import { RECIPES, canCraft, isOwned } from '../sim/crafting';
import type { GameState, Outcome, Resource } from '../sim/types';
import type { Sprites } from './atlas';
import type { Font } from './font';
import { drawHelpPanel } from './help';
import { UI } from './palette';
import { dim, panel } from './ui';
import { HEIGHT, WIDTH, type View } from './view';

const ENDINGS: Record<Outcome, [string, string]> = {
  playing: ['', ''],
  dead: ['LOST TO THE SEA', ''],
  dragged: ['DRAGGED INTO THE DEEPS', ''],
  pearl: ['THE PEARL OF INFINITE VALUE', 'UNTOLD RICHES, AND NO ONE TO SPEND THEM WITH.'],
  friend: ["BRLRLRGGH'H IS FREE", 'ETERNAL FRIENDSHIP. THE PEARL STAYS WHERE IT LIES.'],
};

const TAGS: Record<Outcome, string> = {
  playing: '',
  dead: 'DEAD',
  dragged: 'DRAGGED',
  pearl: 'PEARL',
  friend: 'FRIEND',
};

const CONTROLS: [string, string][] = [
  ['WASD/ARROWS', 'SWIM'],
  ['SPACE', 'ATTACK'],
  ['E', 'CRAFT'],
  ['Q', 'USE SALVE'],
  ['F', 'INTERACT'],
  ['P/ESC', 'PAUSE'],
  ['M', 'MUTE'],
];

const ROW = 8;
const NEEDS_GUN = 'NEEDS THE HARPOON GUN';

export interface Screens {
  title(ctx: CanvasRenderingContext2D, view: View, board: ScoreEntry[]): void;
  paused(ctx: CanvasRenderingContext2D): void;
  help(ctx: CanvasRenderingContext2D): void;
  crafting(ctx: CanvasRenderingContext2D, state: GameState, selection: number): void;
  score(
    ctx: CanvasRenderingContext2D,
    view: View,
    state: GameState,
    screen: Extract<Screen, { kind: 'score' }>,
  ): void;
}

function boardLine(entry: ScoreEntry, index: number): string {
  const place = String(index + 1).padStart(2);
  return `${place}. ${entry.name.padEnd(10)} ${String(entry.score).padStart(6)} ${TAGS[entry.outcome]}`;
}

export function createScreens(font: Font, sprites: Sprites): Screens {
  const board = (
    ctx: CanvasRenderingContext2D,
    entries: ScoreEntry[],
    x: number,
    y: number,
    highlight: number | null,
  ) => {
    font.draw(ctx, 'TOP DIVES', x, y, UI.dim);
    if (entries.length === 0) font.draw(ctx, 'NO SCORES YET', x, y + ROW + 2, UI.dim);
    entries.forEach((entry, i) => {
      const marked = i === highlight;
      font.draw(
        ctx,
        boardLine(entry, i),
        x,
        y + ROW + 2 + i * ROW,
        marked ? UI.highlight : UI.text,
      );
      if (marked) font.draw(ctx, '>', x - 6, y + ROW + 2 + i * ROW, UI.highlight);
    });
  };

  const prompt = (ctx: CanvasRenderingContext2D, view: View, value: string, y: number) => {
    if (Math.floor(view.time * 2) % 2 === 0) font.drawCentred(ctx, value, WIDTH / 2, y, UI.good, 2);
  };

  return {
    title(ctx, view, entries) {
      dim(ctx, WIDTH, HEIGHT, 0.55);
      font.drawCentred(ctx, 'TEPPO', WIDTH / 2 + 2, 12, '#0b1424', 6);
      font.drawCentred(ctx, 'TEPPO', WIDTH / 2, 10, UI.highlight, 6);
      font.drawCentred(ctx, 'FROM THE DEEPS', WIDTH / 2, 44, '#5fe0d0', 2);

      CONTROLS.forEach(([key, action], i) => {
        font.draw(ctx, key, 16, 72 + i * ROW, UI.highlight);
        font.draw(ctx, action, 74, 72 + i * ROW, UI.text);
      });
      font.draw(ctx, 'DIVE, GATHER, CRAFT.', 16, 126, UI.dim);
      font.draw(ctx, 'SOMETHING WAITS IN THE DEEPS.', 16, 126 + ROW, UI.warn);

      board(ctx, entries, 176, 72, null);
      prompt(ctx, view, 'PRESS ENTER TO DIVE', HEIGHT - 18);
      font.drawRight(ctx, 'H HELP', WIDTH - 5, HEIGHT - 9, UI.dim);
    },

    paused(ctx) {
      dim(ctx, WIDTH, HEIGHT, 0.6);
      panel(ctx, 90, 66, 140, 54);
      font.drawCentred(ctx, 'PAUSED', WIDTH / 2, 74, UI.highlight, 3);
      font.drawCentred(ctx, 'P OR ESC TO RESUME', WIDTH / 2, 98, UI.dim);
      font.drawCentred(ctx, 'H HELP', WIDTH / 2, 108, UI.dim);
    },

    help(ctx) {
      dim(ctx, WIDTH, HEIGHT, 0.6);
      drawHelpPanel(ctx, font);
    },

    crafting(ctx, state, selection) {
      dim(ctx, WIDTH, HEIGHT, 0.5);
      panel(ctx, 16, 14, 288, 152, 0.92);
      font.draw(ctx, 'CRAFTING', 24, 20, UI.highlight, 2);
      RECIPES.forEach((recipe, i) => {
        const y = 40 + i * 14;
        const owned = isOwned(state, recipe.id);
        const ready = canCraft(state, recipe.id);
        const locked = recipe.id === 'bolts' && !state.player.upgrades.harpoon;
        if (i === selection) {
          ctx.fillStyle = '#1d3c5a';
          ctx.fillRect(22, y - 3, 276, 16);
          font.draw(ctx, '>', 25, y + 1, UI.highlight);
        }
        ctx.globalAlpha = locked ? 0.55 : 1;
        font.draw(ctx, recipe.name, 33, y, i === selection ? UI.highlight : UI.text);
        font.draw(ctx, locked ? NEEDS_GUN : recipe.effect, 33, y + 6, locked ? UI.warn : UI.dim);

        let x = 160;
        for (const [kind, need] of Object.entries(RECIPE_COSTS[recipe.id]) as [
          Resource,
          number,
        ][]) {
          const have = state.player.inventory[kind];
          ctx.drawImage(sprites.nodes[kind].right, x, y + 1);
          font.draw(ctx, `${have}/${need}`, x + 9, y + 2, have >= need ? UI.good : UI.warn);
          x += 34;
        }
        if (owned) font.drawRight(ctx, 'OWNED', 292, y + 2, UI.dim);
        else if (recipe.id === 'bolts')
          font.drawRight(
            ctx,
            `HAVE ${state.player.ammo}/${AMMO.cap}`,
            292,
            y + 2,
            ready ? UI.good : UI.dim,
          );
        else if (ready) font.drawRight(ctx, 'READY', 292, y + 2, UI.good);
        else if (recipe.id === 'salve')
          font.drawRight(ctx, `HAVE ${state.player.salves}`, 292, y + 2, UI.dim);
        ctx.globalAlpha = 1;
      });
      ctx.fillStyle = UI.panelEdge;
      ctx.fillRect(22, 138, 276, 1);
      const lockedPick = RECIPES[selection].id === 'bolts' && !state.player.upgrades.harpoon;
      font.draw(
        ctx,
        lockedPick ? NEEDS_GUN : RECIPES[selection].usage,
        24,
        142,
        lockedPick ? UI.warn : UI.text,
      );
      font.draw(ctx, 'UP/DOWN SELECT   ENTER CRAFT   E CLOSE', 24, 154, UI.dim);
      font.drawRight(ctx, 'H HELP', 292, 154, UI.dim);
    },

    score(ctx, view, state, screen) {
      const b = screen.breakdown;
      dim(ctx, WIDTH, HEIGHT, 0.82);
      const won = state.outcome === 'pearl' || state.outcome === 'friend';
      const [headline, subline] = ENDINGS[state.outcome];
      font.draw(ctx, headline, 10, 8, won ? UI.good : UI.warn, 2);
      font.draw(ctx, subline, 10, 22, UI.text);

      const rows: [string, number][] = [
        ['TREASURE', b.treasure],
        ['KILLS', b.kills],
        ['DEEDS', b.deeds],
        ['DEPTH', b.depth],
        ['TEPPO', b.boss],
        ['HEALTH', b.health],
        ['SPEED', b.speed],
        ['ENDING', b.ending],
      ];
      panel(ctx, 8, 32, 128, 88);
      rows.forEach(([label, value], i) => {
        font.draw(ctx, label, 14, 38 + i * 8, UI.text);
        font.drawRight(ctx, String(value), 130, 38 + i * 8, UI.text);
      });
      ctx.fillStyle = UI.panelEdge;
      ctx.fillRect(14, 103, 116, 1);
      font.draw(ctx, 'TOTAL', 14, 108, UI.highlight);
      font.drawRight(ctx, String(b.total), 130, 108, UI.highlight);

      board(ctx, screen.board, 176, 32, screen.rank);

      if (screen.cheated) {
        panel(ctx, 8, 124, 304, 26);
        font.draw(ctx, 'TEST RUN - NOT RECORDED', 16, 134, UI.warn);
        prompt(ctx, view, 'PRESS ENTER TO DIVE AGAIN', HEIGHT - 22);
      } else if (screen.entering) {
        panel(ctx, 8, 124, 304, 46);
        font.draw(ctx, 'NEW HIGH SCORE!', 16, 130, UI.highlight, 2);
        font.draw(ctx, 'NAME', 16, 146, UI.dim);
        font.draw(ctx, screen.name, 44, 146, UI.text);
        if (Math.floor(view.time * 3) % 2 === 0) {
          ctx.fillStyle = UI.highlight;
          ctx.fillRect(44 + screen.name.length * 4, 152, 3, 1);
        }
        font.draw(ctx, 'TYPE A NAME. ENTER SAVES, ESC SKIPS', 16, 158, UI.dim);
      } else prompt(ctx, view, 'PRESS ENTER TO DIVE AGAIN', HEIGHT - 22);
    },
  };
}
