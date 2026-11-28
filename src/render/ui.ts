import { UI } from './palette';

export function clock(seconds: number): string {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export function panel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  alpha = 0.85,
): void {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = UI.panel;
  ctx.fillRect(x, y, w, h);
  ctx.globalAlpha = 1;
  ctx.fillStyle = UI.panelEdge;
  ctx.fillRect(x, y, w, 1);
  ctx.fillRect(x, y + h - 1, w, 1);
  ctx.fillRect(x, y, 1, h);
  ctx.fillRect(x + w - 1, y, 1, h);
}

export function bar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fraction: number,
  colour: string,
): void {
  ctx.fillStyle = '#05080f';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = colour;
  ctx.fillRect(x + 1, y + 1, Math.round((w - 2) * Math.max(0, Math.min(1, fraction))), h - 2);
}

export function dim(ctx: CanvasRenderingContext2D, w: number, h: number, alpha: number): void {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#02050c';
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;
}
