import type { Screen } from '../screen';
import { TILE } from '../sim/config';
import type { GameState } from '../sim/types';
import { buildSprites } from './atlas';
import { createEntities } from './entities';
import { createFish } from './fish';
import { createFont } from './font';
import { drawGateDark, drawGateHint } from './gate';
import { createCraftNotice, drawReminder } from './guidance';
import { drawHelpHint } from './help';
import { drawCageProgress, drawLairHints } from './hints';
import { createCraftCue } from './craft-cue';
import { createHud } from './hud';
import { createInkTracker, createInkWisps, drawInkVeil } from './ink';
import { createInkClouds } from './inkclouds';
import { createLighting } from './lighting';
import { createParticles } from './particles';
import { drawPlants } from './plants';
import { createRetreatTracker } from './retreat';
import { createScreens } from './screens';
import { createTerrain } from './terrain';
import { HEIGHT, WIDTH, type View } from './view';

export interface Renderer {
  /** `alpha` is how far the simulation is into its next step, 0..1, for interpolation. */
  draw(state: GameState, screen: Screen, alpha: number): void;
  resize(): void;
}

const MAX_FRAME_SECONDS = 0.1;

export function createRenderer(canvas: HTMLCanvasElement): Renderer {
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d')!;

  const sprites = buildSprites();
  const font = createFont();
  const terrain = createTerrain();
  const lighting = createLighting();
  const particles = createParticles();
  const entities = createEntities(sprites);
  const craftCue = createCraftCue();
  const hud = createHud(font, sprites, craftCue);
  const screens = createScreens(font, sprites);
  const retreat = createRetreatTracker();
  const fish = createFish();
  const inkTracker = createInkTracker();
  const inkWisps = createInkWisps();
  const inkClouds = createInkClouds();
  const craftNotice = createCraftNotice();
  const view: View = { camX: 0, camY: 0, time: 0, retreat: 0, diverPitch: 0, teppoPitch: 0 };
  let ink = 0;
  /** Scene captured when help opens; help redraws over it so nothing animates behind the panel. */
  let frozen: HTMLCanvasElement | null = null;
  let lastTime = performance.now() / 1000;

  function placeCamera(state: GameState): void {
    const { world, player } = state;
    view.camX = Math.round(
      Math.max(0, Math.min(world.width * TILE - WIDTH, player.pos.x - WIDTH / 2)),
    );
    view.camY = Math.round(
      Math.max(0, Math.min(world.height * TILE - HEIGHT, player.pos.y - HEIGHT / 2)),
    );
  }

  function drawBackdrop(state: GameState): void {
    const { world } = state;
    terrain.drawBackground(ctx, view, world);
    lighting.drawRays(ctx, view, world);
    drawPlants(ctx, view, world, false);
    terrain.drawTerrain(ctx, view, world);
    drawPlants(ctx, view, world, true);
  }

  function drawScene(state: GameState, alpha: number, dt: number): void {
    const { world } = state;
    terrain.drawBackground(ctx, view, world);
    lighting.drawRays(ctx, view, world);
    fish.draw(ctx, view);
    drawPlants(ctx, view, world, false);
    terrain.drawTerrain(ctx, view, world);

    ctx.globalAlpha = 0.6 + 0.2 * Math.sin(view.time * 2);
    for (const pocket of world.airPockets)
      ctx.drawImage(
        sprites.pocket,
        Math.round(pocket.pos.x - view.camX - sprites.pocket.width / 2),
        Math.round(pocket.pos.y - view.camY - sprites.pocket.height / 2),
      );
    ctx.globalAlpha = 1;

    entities.drawCage(ctx, view, state);
    entities.drawNodes(ctx, view, state);
    entities.drawEnemies(ctx, view, state);
    entities.drawTeppo(ctx, view, state);
    entities.drawProjectiles(ctx, view, state, alpha);
    drawPlants(ctx, view, world, true);
    inkClouds.draw(ctx, view, state);

    particles.update(state, view, dt);
    particles.drawMotes(ctx, view);
    particles.draw(ctx, view);

    entities.trackDiver(view, state);
    ctx.imageSmoothingEnabled = true;
    lighting.drawDarkness(ctx, view, state, ink);
    ctx.imageSmoothingEnabled = false;
    fish.drawGlow(ctx, view);
    drawInkVeil(ctx, state.player.pos.x - view.camX, state.player.pos.y - view.camY, ink);
    inkWisps.draw(ctx, view.time, ink);
    drawGateDark(ctx, view, state);
    entities.drawPearl(ctx, view, state);
    entities.drawTeppoFx(ctx, view, state, alpha);
    particles.drawRopes(ctx, view);
    entities.drawDiver(ctx, view, state);
  }

  function resize(): void {
    const ratio = window.devicePixelRatio || 1;
    const scale = Math.max(
      1,
      Math.floor(Math.min((innerWidth * ratio) / WIDTH, (innerHeight * ratio) / HEIGHT)),
    );
    canvas.style.width = `${(WIDTH * scale) / ratio}px`;
    canvas.style.height = `${(HEIGHT * scale) / ratio}px`;
  }
  resize();

  function drawScreen(
    state: GameState,
    screen: Exclude<Screen, { kind: 'help' }>,
    alpha: number,
  ): void {
    const now = performance.now() / 1000;
    const dt = Math.min(MAX_FRAME_SECONDS, Math.max(0, now - lastTime));
    lastTime = now;
    view.time = now;
    view.retreat = retreat.update(state, dt);
    ink = inkTracker.update(state, dt);
    ctx.imageSmoothingEnabled = false;

    placeCamera(state);
    fish.update(state, view, dt);
    craftNotice.update(state, dt, screen.kind === 'playing');
    craftCue.update(state, screen.kind === 'crafting');
    if (screen.kind === 'title') {
      drawBackdrop(state);
      return screens.title(ctx, view, screen.board);
    }
    drawScene(state, alpha, dt);
    switch (screen.kind) {
      case 'score':
        return screens.score(ctx, view, state, screen);
      case 'crafting':
        return screens.crafting(ctx, state, screen.selection);
      case 'paused':
        hud.draw(ctx, view, state);
        return screens.paused(ctx);
      case 'playing':
        hud.draw(ctx, view, state);
        drawCageProgress(ctx, view, state);
        drawLairHints(ctx, font, state);
        drawReminder(ctx, font, state);
        craftNotice.draw(ctx, font);
        drawHelpHint(ctx, font);
        return drawGateHint(ctx, font, state);
    }
  }

  return {
    resize,
    draw(state, screen, alpha) {
      if (screen.kind !== 'help') {
        frozen = null;
        return drawScreen(state, screen, alpha);
      }
      if (frozen) ctx.drawImage(frozen, 0, 0);
      else {
        drawScreen(state, screen.from, alpha);
        frozen = document.createElement('canvas');
        frozen.width = WIDTH;
        frozen.height = HEIGHT;
        frozen.getContext('2d')!.drawImage(canvas, 0, 0);
      }
      screens.help(ctx);
    },
  };
}
