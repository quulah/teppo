import { createAudio } from './audio/audio';
import { TEST_CODE, createCodeMatcher } from './cheat';
import { createInput, type KeyPress } from './input';
import { createRenderer } from './render/renderer';
import { NAME_MAX, addScore, loadName, loadScores, qualifies, saveName } from './scores';
import type { Screen } from './screen';
import { applyCheat } from './sim/cheat';
import { RECIPES, craft } from './sim/crafting';
import { scoreBreakdown } from './sim/score';
import { createGame, step } from './sim/step';
import type { SimEvent } from './sim/types';

const STEP = 1 / 60;
const MAX_STEPS_PER_FRAME = 5;
const NAME_ENTRY_DELAY_MS = 400;

const renderer = createRenderer(document.getElementById('game') as HTMLCanvasElement);
const audio = createAudio();
const input = createInput(window);
const matcher = createCodeMatcher(TEST_CODE);

const seedParam = new URLSearchParams(location.search).get('seed');
const fixedSeed = seedParam !== null && /^\d+$/.test(seedParam) ? Number(seedParam) >>> 0 : null;
const nextSeed = () => fixedSeed ?? Math.floor(Math.random() * 2 ** 32);

let state = createGame(nextSeed());
let screen: Screen = { kind: 'title', board: loadScores() };
let accumulator = 0;
let salveQueued = false;
let last = performance.now();
let runEndedAt = 0;

function startRun(): void {
  state = createGame(nextSeed());
  screen = { kind: 'playing' };
  accumulator = 0;
  salveQueued = false;
  matcher.reset();
  input.clearAttack();
}

function endRun(now: number): void {
  runEndedAt = now;
  const breakdown = scoreBreakdown(state);
  const board = loadScores();
  screen = {
    kind: 'score',
    breakdown,
    board,
    entering: !state.cheated && qualifies(board, breakdown.total),
    name: loadName(),
    rank: null,
    cheated: state.cheated,
  };
}

function submitName(score: Extract<Screen, { kind: 'score' }>): void {
  const name = score.name.trim();
  if (name.length === 0 || state.outcome === 'playing') return;
  const entry = {
    name,
    score: score.breakdown.total,
    outcome: state.outcome,
    date: new Date().toISOString().slice(0, 10),
  };
  saveName(name);
  score.board = addScore(entry);
  score.rank = score.board.indexOf(entry);
  score.entering = false;
}

function onKey({ code, key }: KeyPress, now: number): void {
  audio.resume();
  if (screen.kind === 'playing') {
    const result = matcher.feed(key);
    if (result !== 'ignored') {
      if (result === 'done') applyCheat(state);
      return;
    }
  } else matcher.reset();
  const typing = screen.kind === 'score' && screen.entering;
  if (code === 'KeyM' && !typing) {
    audio.toggleMute();
    return;
  }
  const confirm = code === 'Enter' || code === 'Space';
  const pause = code === 'KeyP' || code === 'Escape';

  if (screen.kind === 'help') {
    if (code === 'KeyH' || code === 'Escape') {
      screen = screen.from;
      accumulator = 0;
    }
    return;
  }
  if (code === 'KeyH' && !typing && screen.kind !== 'score') {
    screen = { kind: 'help', from: screen };
    input.clearAttack();
    return;
  }

  switch (screen.kind) {
    case 'title':
      if (confirm) startRun();
      break;
    case 'playing':
      if (code === 'KeyE') screen = { kind: 'crafting', selection: 0 };
      else if (pause) screen = { kind: 'paused' };
      else if (code === 'KeyQ') salveQueued = true;
      break;
    case 'paused':
      if (pause) screen = { kind: 'playing' };
      break;
    case 'crafting': {
      const count = RECIPES.length;
      if (code === 'ArrowUp' || code === 'KeyW')
        screen.selection = (screen.selection + count - 1) % count;
      else if (code === 'ArrowDown' || code === 'KeyS')
        screen.selection = (screen.selection + 1) % count;
      else if (confirm) craft(state, RECIPES[screen.selection].id);
      else if (code === 'KeyE' || code === 'Escape') screen = { kind: 'playing' };
      break;
    }
    case 'score':
      if (!screen.entering) {
        if (confirm && now - runEndedAt >= NAME_ENTRY_DELAY_MS) startRun();
      } else if (code === 'Escape') screen.entering = false;
      else if (now - runEndedAt < NAME_ENTRY_DELAY_MS) break;
      else if (code === 'Enter') submitName(screen);
      else if (code === 'Backspace') screen.name = screen.name.slice(0, -1);
      else if (key.length === 1 && screen.name.length < NAME_MAX) screen.name += key;
      break;
  }
}

function frame(now: number): void {
  const elapsed = Math.min((now - last) / 1000, MAX_STEPS_PER_FRAME * STEP);
  last = now;

  // step() clears state.events each time, so gather a whole frame's worth for audio and renderer.
  const events: SimEvent[] = [];
  state.events = [];
  for (const press of input.takePresses()) onKey(press, now);
  events.push(...state.events);

  const held = input.snapshot();
  if (screen.kind === 'playing') {
    accumulator += elapsed;
    for (let n = 0; n < MAX_STEPS_PER_FRAME && accumulator >= STEP; n++) {
      step(state, { ...held, useSalve: salveQueued }, STEP);
      salveQueued = false;
      accumulator -= STEP;
      events.push(...state.events);
    }
    if (accumulator >= STEP) accumulator = 0;
    if (state.outcome !== 'playing') endRun(now);
  }
  state.events = events;

  if (screen.kind === 'title' || screen.kind === 'score') audio.setMusic('calm', 'shallows');
  else audio.setMusic(state.mood, state.musicDepth);
  audio.handle(events);
  renderer.draw(state, screen, accumulator / STEP);
  requestAnimationFrame(frame);
}

window.addEventListener('resize', () => renderer.resize());
requestAnimationFrame(frame);
