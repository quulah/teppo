import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const SHOTS = 'e2e/screenshots';
const URL = '/?seed=7';

async function open(page: Page, clock = false): Promise<string[]> {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  if (clock) await page.clock.install();
  await page.goto(URL);
  await expect(page.locator('#game')).toBeVisible();
  return errors;
}

async function shot(page: Page, name: string): Promise<Buffer> {
  mkdirSync(SHOTS, { recursive: true });
  return page.locator('#game').screenshot({ path: `${SHOTS}/${name}.png` });
}

async function distinctColours(page: Page): Promise<number> {
  return page.evaluate(() => {
    const src = document.getElementById('game') as HTMLCanvasElement;
    const probe = document.createElement('canvas');
    probe.width = 64;
    probe.height = 36;
    const ctx = probe.getContext('2d')!;
    ctx.drawImage(src, 0, 0, probe.width, probe.height);
    const px = ctx.getImageData(0, 0, probe.width, probe.height).data;
    const seen = new Set<number>();
    for (let i = 0; i < px.length; i += 4) seen.add((px[i] << 16) | (px[i + 1] << 8) | px[i + 2]);
    return seen.size;
  });
}

async function holdKeys(page: Page, keys: string[], ms: number): Promise<void> {
  for (const key of keys) await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  for (const key of keys) await page.keyboard.up(key);
}

test('title screen renders', async ({ page }) => {
  const errors = await open(page);
  await page.waitForTimeout(500);
  const box = await page.locator('#game').boundingBox();
  expect(box!.width).toBeGreaterThan(0);
  expect(box!.height).toBeGreaterThan(0);
  expect(await distinctColours(page)).toBeGreaterThan(8);
  await shot(page, '01-title');
  expect(errors).toEqual([]);
});

test('dive: swim for fifteen seconds', async ({ page }) => {
  const errors = await open(page);
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  const start = await shot(page, '02-dive-start');
  await holdKeys(page, ['KeyD', 'KeyS'], 3000);
  const moving = await shot(page, '03-dive-moving');
  await page.waitForTimeout(12_000 - 3300);
  const late = await shot(page, '04-dive-15s');
  expect(await distinctColours(page)).toBeGreaterThan(8);
  expect(moving.equals(start)).toBe(false);
  expect(late.equals(start)).toBe(false);
  expect(errors).toEqual([]);
});

test('crafting menu opens and closes', async ({ page }) => {
  const errors = await open(page);
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  await page.keyboard.press('KeyE');
  await page.waitForTimeout(300);
  await shot(page, '05-crafting');
  await page.keyboard.press('KeyE');
  await page.waitForTimeout(300);
  expect(errors).toEqual([]);
});

test('score flow: die, enter a name, see the board', async ({ page }) => {
  const errors = await open(page, true);
  await page.clock.runFor(100);
  await page.keyboard.press('Space');
  await page.clock.runFor(120_000);
  await shot(page, '06-score');
  await page.clock.runFor(600);
  await page.keyboard.type('Teppo');
  await page.keyboard.press('Enter');
  await page.clock.runFor(100);

  await page.reload();
  await expect(page.locator('#game')).toBeVisible();
  await page.clock.runFor(200);
  await shot(page, '07-title-board');
  expect(await distinctColours(page)).toBeGreaterThan(8);
  expect(errors).toEqual([]);
});

test('help overlay freezes the dive and closes again', async ({ page }) => {
  const errors = await open(page);
  await page.keyboard.press('Space');
  await page.waitForTimeout(500);
  await page.keyboard.press('KeyH');
  await page.waitForTimeout(300);
  const open1 = await shot(page, '08-help');
  await page.waitForTimeout(1500);
  expect((await shot(page, '08-help-later')).equals(open1)).toBe(true);
  await page.keyboard.press('KeyH');
  await page.waitForTimeout(1000);
  const resumed = await shot(page, '08-help-closed');
  expect(resumed.equals(open1)).toBe(false);
  await page.waitForTimeout(500);
  expect((await shot(page, '08-help-closed-later')).equals(resumed)).toBe(false);
  expect(errors).toEqual([]);
});

test('help opens from the title and closes with escape', async ({ page }) => {
  const errors = await open(page);
  await page.keyboard.press('KeyH');
  await page.waitForTimeout(300);
  const help = await shot(page, '09-help-title');
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  expect((await shot(page, '09-help-still')).equals(help)).toBe(true);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  expect((await shot(page, '09-title-back')).equals(help)).toBe(false);
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  await page.keyboard.press('KeyP');
  await page.waitForTimeout(300);
  await shot(page, '10-paused');
  expect(errors).toEqual([]);
});

test('test code loads the loadout without opening menus', async ({ page }) => {
  const errors = await open(page);
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  await page.keyboard.type('+TEPPOISBEST');
  await page.waitForTimeout(500);
  const first = await shot(page, '11-cheat');
  await page.waitForTimeout(700);
  const later = await shot(page, '11-cheat-later');
  expect(later.equals(first)).toBe(false);
  expect(errors).toEqual([]);
});
