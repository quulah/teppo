import type { World } from '../sim/types';
import { hash } from './hash';
import { PLANT_COLOURS } from './palette';
import { HEIGHT, WIDTH, type View } from './view';

const SEGMENT = 3;
const MARGIN = 24;

function inFront(index: number): boolean {
  return hash(index, 3) > 0.65;
}

export function drawPlants(
  ctx: CanvasRenderingContext2D,
  view: View,
  world: World,
  front: boolean,
): void {
  world.plants.forEach((plant, index) => {
    if (inFront(index) !== front) return;
    const sx = plant.pos.x - view.camX;
    const sy = plant.pos.y - view.camY;
    if (sx < -MARGIN || sx > WIDTH + MARGIN || sy < 0 || sy - plant.height > HEIGHT) return;

    const colours = PLANT_COLOURS[plant.zone];
    const blades = 1 + Math.floor(hash(index, 1) * 3);
    const speed = 1 + hash(index, 2) * 0.8;
    const phase = hash(index, 4) * Math.PI * 2;
    for (let b = 0; b < blades; b++) {
      const rootX = sx + (b - (blades - 1) / 2) * 3;
      const height = plant.height * (0.65 + 0.35 * hash(index, 10 + b));
      const segments = Math.max(2, Math.ceil(height / SEGMENT));
      const colour = colours[(index + b) % colours.length];
      const light = colours[(index + b + 1) % colours.length];
      const amplitude = height * 0.14;
      for (let k = 0; k < segments; k++) {
        const along = k / segments;
        const bend = Math.sin(view.time * speed + phase + b + k * 0.45) * amplitude * along * along;
        const x = Math.round(rootX + bend);
        const y = Math.round(sy - (k + 1) * SEGMENT);
        const width = along > 0.66 ? 1 : 2;
        ctx.fillStyle = colour;
        ctx.fillRect(x, y, width, SEGMENT);
        if (width === 2) {
          ctx.fillStyle = light;
          ctx.fillRect(x + 1, y, 1, SEGMENT);
        }
        if (k % 4 === 3) {
          ctx.fillStyle = colour;
          ctx.fillRect(x + (k % 8 === 3 ? 2 : -1), y, 1, 2);
        }
      }
    }
  });
}
