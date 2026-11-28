import type { ScoreEntry } from '../scores';
import type { Screen } from '../screen';
import { ENEMIES, PLAYER, RECIPE_COSTS, TEPPO, TILE } from '../sim/config';
import { RECIPES, canCraft, isOwned } from '../sim/crafting';
import { scoreBreakdown } from '../sim/score';
import { encounterBegun } from '../sim/teppo';
import type { EnemyKind, GameState, Outcome, Resource, ZoneName } from '../sim/types';
import { tileSolid, zoneAt } from '../sim/world';

export interface Renderer {
  /** `alpha` is how far the simulation is into its next step, 0..1, for interpolation. */
  draw(state: GameState, screen: Screen, alpha: number): void;
  resize(): void;
}

const WIDTH = 320;
const HEIGHT = 180;
const LINE = 9;
const PIXELS_PER_METRE = 10;

const WATER: Record<ZoneName, string> = {
  shallows: '#1b6f9c',
  kelp: '#124a52',
  abyss: '#070d1f',
  lair: '#1a0b24',
};
const NODE_COLOURS: Record<Resource, string> = {
  shell: '#f2d0c0',
  stone: '#8a8f98',
  kelp: '#4fae4a',
  scrap: '#c27b3a',
  pearl: '#ffffff',
};
const ENEMY_COLOURS: Record<EnemyKind, string> = {
  jellyfish: '#e58cff',
  turtle: '#6b8f3a',
  shark: '#9fb4c4',
  anglerfish: '#ffb347',
};
const ENDINGS: Record<Outcome, string> = {
  playing: '',
  dead: 'LOST TO THE SEA',
  dragged: 'DRAGGED INTO THE DEEPS',
  victory: 'TEPPO IS DEFEATED',
};
const TEXT = '#e8f4ff';
const DIM = '#7f97a8';
const GOOD = '#8fe08f';
const WARN = '#ff6b5e';
const HIGHLIGHT = '#ffe066';

function clock(seconds: number): string {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

function boardLine(entry: ScoreEntry, index: number): string {
  const place = String(index + 1).padStart(2);
  return `${place}. ${entry.name.padEnd(10)} ${String(entry.score).padStart(6)} ${entry.outcome}`;
}

export function createRenderer(canvas: HTMLCanvasElement): Renderer {
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d')!;

  const rect = (x: number, y: number, w: number, h: number, colour: string) => {
    ctx.fillStyle = colour;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const text = (value: string, x: number, y: number, colour = TEXT) => {
    ctx.fillStyle = colour;
    ctx.fillText(value, x, y);
  };
  const lines = (values: string[], x: number, y: number, colour = TEXT) =>
    values.forEach((value, i) => text(value, x, y + i * LINE, colour));
  const board = (entries: ScoreEntry[], x: number, y: number, highlight: number | null) => {
    if (entries.length === 0) text('No scores yet', x, y, DIM);
    entries.forEach((entry, i) =>
      text(boardLine(entry, i), x, y + i * LINE, i === highlight ? HIGHLIGHT : TEXT),
    );
  };

  function drawWorld(state: GameState): void {
    const { world, player, teppo } = state;
    const camX = Math.max(0, Math.min(world.width * TILE - WIDTH, player.pos.x - WIDTH / 2));
    const camY = Math.max(0, Math.min(world.height * TILE - HEIGHT, player.pos.y - HEIGHT / 2));
    const box = (x: number, y: number, w: number, h: number, colour: string) =>
      rect(x - w / 2 - camX, y - h / 2 - camY, w, h, colour);

    rect(0, 0, WIDTH, HEIGHT, WATER[zoneAt(world, player.pos.y)]);
    for (const pocket of world.airPockets)
      box(pocket.pos.x, pocket.pos.y, pocket.radius * 2, pocket.radius * 2, '#bfe9ff');
    for (const plant of world.plants)
      box(plant.pos.x, plant.pos.y - plant.height / 2, 2, plant.height, '#2f8f4e');
    for (let ty = Math.floor(camY / TILE); ty <= Math.floor((camY + HEIGHT) / TILE); ty++)
      for (let tx = Math.floor(camX / TILE); tx <= Math.floor((camX + WIDTH) / TILE); tx++)
        if (tileSolid(world, tx, ty))
          rect(tx * TILE - camX, ty * TILE - camY, TILE, TILE, '#3b3340');

    for (const node of state.nodes) box(node.pos.x, node.pos.y, 5, 5, NODE_COLOURS[node.kind]);
    for (const enemy of state.enemies) {
      const size = ENEMIES[enemy.kind].radius * 2;
      box(enemy.pos.x, enemy.pos.y, size, size, enemy.hostile ? WARN : ENEMY_COLOURS[enemy.kind]);
      box(enemy.pos.x + enemy.facing * (size / 2 - 1), enemy.pos.y - 1, 2, 2, '#000000');
    }

    if (
      teppo.state !== 'waiting' ||
      player.pos.y > world.zones[world.zones.length - 1].top - HEIGHT
    ) {
      if (teppo.tether) {
        ctx.strokeStyle = HIGHLIGHT;
        ctx.beginPath();
        ctx.moveTo(teppo.pos.x - camX, teppo.pos.y - camY);
        ctx.lineTo(player.pos.x - camX, player.pos.y - camY);
        ctx.stroke();
      }
      const colour =
        teppo.state === 'stunned' ? '#7a7a9a' : teppo.phase === 2 ? '#c02a5a' : '#2ac0a0';
      box(teppo.pos.x, teppo.pos.y, TEPPO.radius * 2, TEPPO.radius * 3, colour);
    }

    // Blink while invulnerable.
    if (player.invulnerable === 0 || Math.floor(state.time * 20) % 2 === 0) {
      const size = PLAYER.radius * 2;
      box(player.pos.x, player.pos.y, size, size, '#ffd23f');
      box(player.pos.x + player.facing * (PLAYER.radius + 2), player.pos.y, 4, 2, TEXT);
    }
    for (const shot of state.projectiles)
      box(shot.pos.x, shot.pos.y, 4, 4, shot.from === 'teppo' ? '#ff4fd8' : TEXT);
  }

  function drawHud(state: GameState): void {
    const { player, teppo } = state;
    rect(0, 0, WIDTH, LINE * 2 + 2, 'rgba(0, 0, 0, 0.6)');
    const flash = player.lowOxygen && Math.floor(state.time * 4) % 2 === 0;
    text(`HP ${Math.ceil(player.hp)}`, 2, 1, player.hp < PLAYER.hp / 4 ? WARN : TEXT);
    text(`O2 ${Math.ceil(player.oxygen)}/${player.oxygenMax}`, 44, 1, flash ? WARN : TEXT);
    text(`${Math.floor(player.pos.y / PIXELS_PER_METRE)}m`, 112, 1);
    text(clock(state.time), 148, 1);
    text(`SCORE ${scoreBreakdown(state).total}`, 180, 1);
    const inventory = Object.entries(player.inventory).map(([kind, count]) => `${kind} ${count}`);
    inventory.push(`salve ${player.salves}`);
    if (player.upgrades.ward) inventory.push(`ward ${player.wardCharges}`);
    text(inventory.join('  '), 2, 1 + LINE);

    if (encounterBegun(teppo)) {
      rect(60, HEIGHT - 8, 200, 5, '#000000');
      rect(60, HEIGHT - 8, (200 * teppo.hp) / TEPPO.hp, 5, WARN);
      text('TEPPO', 28, HEIGHT - 10);
    } else if (teppo.warned) {
      text('TEPPO IS COMING', 120, HEIGHT - 12, WARN);
    }
  }

  function drawCrafting(state: GameState, selection: number): void {
    rect(20, 24, WIDTH - 40, HEIGHT - 30, 'rgba(0, 0, 0, 0.85)');
    text('CRAFTING   Up/Down select, Enter craft, E close', 26, 28, DIM);
    RECIPES.forEach((recipe, i) => {
      const y = 40 + i * (LINE * 2 + 2);
      const owned = isOwned(state, recipe.id);
      const status = owned ? 'OWNED' : canCraft(state, recipe.id) ? 'CAN CRAFT' : '';
      const cost = Object.entries(RECIPE_COSTS[recipe.id])
        .map(([kind, amount]) => `${amount} ${kind}`)
        .join(', ');
      text(
        `${i === selection ? '>' : ' '} ${recipe.name}`,
        26,
        y,
        i === selection ? HIGHLIGHT : TEXT,
      );
      text(status, 230, y, owned ? DIM : GOOD);
      text(`  ${cost}: ${recipe.effect}`, 26, y + LINE, DIM);
    });
  }

  function drawTitle(entries: ScoreEntry[]): void {
    rect(0, 0, WIDTH, HEIGHT, 'rgba(0, 0, 0, 0.8)');
    text('TEPPO FROM THE DEEPS', 100, 6, HIGHLIGHT);
    lines(
      [
        'WASD / arrows  swim',
        'Space          attack',
        'E              craft',
        'Q              use salve',
        'P / Escape     pause',
        'M              mute',
      ],
      8,
      24,
    );
    text('Dive, gather, craft.', 8, 88, DIM);
    text('Teppo comes at 4:00.', 8, 88 + LINE, DIM);
    text('TOP DIVES', 150, 24, DIM);
    board(entries, 150, 24 + LINE, null);
    text('Press Enter to dive', 104, HEIGHT - 14, GOOD);
  }

  function drawScore(state: GameState, screen: Extract<Screen, { kind: 'score' }>): void {
    const b = screen.breakdown;
    rect(0, 0, WIDTH, HEIGHT, 'rgba(0, 0, 0, 0.85)');
    text(ENDINGS[state.outcome], 8, 6, state.outcome === 'victory' ? GOOD : WARN);
    const rows: [string, number][] = [
      ['Treasure', b.treasure],
      ['Kills', b.kills],
      ['Depth', b.depth],
      ['Teppo', b.boss],
      ['Health', b.health],
      ['Speed', b.speed],
      ['TOTAL', b.total],
    ];
    lines(
      rows.map(([label, value]) => `${label.padEnd(9)}${String(value).padStart(7)}`),
      8,
      24,
    );
    text('TOP DIVES', 150, 24, DIM);
    board(screen.board, 150, 24 + LINE, screen.rank);
    if (screen.entering) {
      text(`New high score! Name: ${screen.name}_`, 8, HEIGHT - 24, HIGHLIGHT);
      text('Type 1-10 characters, Enter to save', 8, HEIGHT - 14, DIM);
    } else {
      text('Press Enter to dive again', 8, HEIGHT - 14, GOOD);
    }
  }

  function resize(): void {
    const scale = Math.max(1, Math.floor(Math.min(innerWidth / WIDTH, innerHeight / HEIGHT)));
    canvas.style.width = `${WIDTH * scale}px`;
    canvas.style.height = `${HEIGHT * scale}px`;
  }
  resize();

  return {
    resize,
    draw(state, screen) {
      ctx.font = '8px monospace';
      ctx.textBaseline = 'top';
      drawWorld(state);
      if (screen.kind === 'title') return drawTitle(screen.board);
      if (screen.kind === 'score') return drawScore(state, screen);
      drawHud(state);
      if (screen.kind === 'crafting') drawCrafting(state, screen.selection);
      if (screen.kind === 'paused') {
        rect(0, 0, WIDTH, HEIGHT, 'rgba(0, 0, 0, 0.6)');
        text('PAUSED   P or Escape to resume', 84, 84);
      }
    },
  };
}
