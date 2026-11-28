import type { Screen } from '../screen';
import { TILE } from '../sim/config';
import type { GameState } from '../sim/types';
import { buildSprites } from './atlas';
import { createEntities } from './entities';
import { createFont } from './font';
import { createHud } from './hud';
import { createLighting } from './lighting';
import { createParticles } from './particles';
import { drawPlants } from './plants';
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
  const hud = createHud(font, sprites);
  const screens = createScreens(font, sprites);
  const view: View = { camX: 0, camY: 0, time: 0 };
  let lastTime = performance.now() / 1000;

  function drawScene(state: GameState, alpha: number, dt: number): void {
    const { world, player } = state;
    view.camX = Math.round(
      Math.max(0, Math.min(world.width * TILE - WIDTH, player.pos.x - WIDTH / 2)),
    );
    view.camY = Math.round(
      Math.max(0, Math.min(world.height * TILE - HEIGHT, player.pos.y - HEIGHT / 2)),
    );

    terrain.drawBackground(ctx, view, world);
    lighting.drawRays(ctx, view, world);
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

    entities.drawNodes(ctx, view, state);
    entities.drawEnemies(ctx, view, state);
    entities.drawTeppo(ctx, view, state);
    entities.drawDiver(ctx, view, state);
    entities.drawProjectiles(ctx, view, state, alpha);
    drawPlants(ctx, view, world, true);

    particles.update(state, view, dt);
    particles.drawMotes(ctx, view);
    particles.draw(ctx, view);

    ctx.imageSmoothingEnabled = true;
    lighting.drawDarkness(ctx, view, state);
    ctx.imageSmoothingEnabled = false;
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

  return {
    resize,
    draw(state, screen, alpha) {
      const now = performance.now() / 1000;
      const dt = Math.min(MAX_FRAME_SECONDS, Math.max(0, now - lastTime));
      lastTime = now;
      view.time = now;
      ctx.imageSmoothingEnabled = false;

      drawScene(state, alpha, dt);
      switch (screen.kind) {
        case 'title':
          return screens.title(ctx, view, screen.board);
        case 'score':
          return screens.score(ctx, view, state, screen);
        case 'crafting':
          hud.draw(ctx, view, state);
          return screens.crafting(ctx, state, screen.selection);
        case 'paused':
          hud.draw(ctx, view, state);
          return screens.paused(ctx);
        case 'playing':
          return hud.draw(ctx, view, state);
      }
    },
  };
}
