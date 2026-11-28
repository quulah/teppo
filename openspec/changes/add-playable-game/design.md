## Context

Empty repository. One developer, a static site, a five-minute game. Art and audio must be produced in code because there are no assets and no artist.

## Goals / Non-Goals

**Goals:** playable start to finish; simulation testable without a browser; tuning in one place; rendering and audio replaceable without touching game rules.

**Non-Goals:** engine-grade generality, entity-component systems, mobile, networking, asset pipelines.

## Decisions

### Stack
TypeScript (strict), Vite, Canvas2D, WebAudio, no runtime dependencies. Vitest for the simulation, Playwright for one browser smoke test, Prettier for formatting. Considered Phaser: rejected because its lighting needs normal maps and its size and API surface outweigh a game this small; a darkness canvas composited over the scene gives the look with a few dozen lines.

### Module layout and the one-way dependency rule

```
index.html
src/main.ts            boot, fixed-step loop, screen state machine, wiring
src/input.ts           keyboard -> Input snapshot
src/scores.ts          localStorage top ten (validated on read)
src/sim/config.ts      every tuning number; the only home for balance
src/sim/rng.ts         seeded PRNG (mulberry32)
src/sim/types.ts       GameState, Input, SimEvent and entity types
src/sim/world.ts       generateWorld(seed)
src/sim/step.ts        createGame(seed), step(state, input, dt)
src/sim/enemies.ts     minor threat behaviour
src/sim/teppo.ts       boss behaviour
src/sim/crafting.ts    recipes, canCraft, craft
src/sim/score.ts       scoreBreakdown(state)
src/render/            renderer, sprites, lighting, plants, particles, hud, screens
src/audio/             music, sfx
tests/                 Vitest specs for src/sim and src/scores
e2e/                   Playwright smoke test
```

`src/sim` imports nothing outside itself and touches no DOM, time or `Math.random`. `render` and `audio` read `GameState` and `SimEvent`s and never mutate state. `main.ts` is the only file that knows all three.

### Simulation contract

```ts
type Mood = 'calm' | 'danger' | 'boss';
type Outcome = 'playing' | 'dead' | 'dragged' | 'pearl' | 'friend';
type EnemyKind = 'jellyfish' | 'turtle' | 'shark' | 'anglerfish' | 'squid'; // Player gains `inked` seconds; events `inkSpit` and `inked`
type Resource = 'shell' | 'stone' | 'kelp' | 'scrap' | 'pearl';
type Upgrade = 'harpoon' | 'armour' | 'tank' | 'lamp' | 'ward';

interface Input {            // held state plus edge-triggered presses for this step
  moveX: -1 | 0 | 1; moveY: -1 | 0 | 1;
  attack: boolean; useSalve: boolean; interact: boolean; // interact is held, not an edge
}

interface GameState {
  seed: number; time: number;            // seconds of simulated play
  world: World;                           // tiles, zone bounds, air pockets, plants (static)
  player: Player;                         // pos, vel, facing, hp, oxygen, oxygenMax, inventory, upgrades, salves, wardCharges, invulnerable, attackCooldown, maxDepth
  nodes: ResourceNode[]; enemies: Enemy[]; projectiles: Projectile[];
  teppo: Teppo;                           // state: 'waiting' | 'rising' | 'fighting' | 'stunned' | 'gone', hp (floor 10), phase, tether
  lair: { pearl: { pos; taken }; cage: { pos; progress } };  // objectives, claimable only once teppo.state is 'gone'
  mood: Mood; outcome: Outcome;
  stats: { treasure: number; kills: number };
  events: SimEvent[];                     // cleared at the start of each step, filled during it
}

createGame(seed: number): GameState
step(state: GameState, input: Input, dt: number): void   // mutates in place; no-op once outcome != 'playing'
craft(state: GameState, id: RecipeId): boolean
scoreBreakdown(state: GameState): { treasure; kills; depth; boss; health; speed; total }
```

`SimEvent` is a discriminated union (`collect`, `attack`, `hit`, `hurt`, `kill`, `craft`, `lowOxygen`, `teppoWarning`, `teppoArrives`, `teppoRetreats`, `tether`, `tetherBreak`, `phase2`, `claim` with `ending: 'pearl' | 'friend'`, `defeat`), each carrying a position where one makes sense. It is the only channel from rules to sound and particles.

State is mutated in place: one small game, one owner, and immutable copies of a tile map sixty times a second buy nothing.

### Loop
Fixed 60 Hz simulation step with an accumulator, capped at 5 steps per frame; rendering once per animation frame. Crafting and pause stop stepping rather than passing a flag into the simulation, which is what makes "time stops" true by construction.

### World
Internal resolution 320x180. Tiles 16 px. World 30 tiles wide (480 px) by 580 tiles deep (9280 px). Zone bounds by depth: Shallows 0-2000, Kelp Forest 2000-4600, Abyss 4600-8800, lair 8800-9280. The deep gate sits at depth 8400 (`WORLD.gateDepth`): without the dive lamp the diver cannot move below it; the renderer draws the water beyond as black and shows a hint. Per-zone spawn counts in `ZONE_TABLES` scale with the zone's length relative to the original table (700, 800, 700, 200 px). Generation: solid side walls whose thickness wanders by seeded noise, plus ledges and outcrops, then a guaranteed open channel at least 4 tiles wide carved along a wandering centre line; the lair is an open cavern. A flood-fill test asserts reachability for many seeds. Nodes, air pockets (one roughly every 800 px of depth), plants and spawns are placed on free tiles adjacent to terrain by zone tables in `config.ts`.

### Starting balance (all in `config.ts`, to be tuned by play)

| Thing | Value |
|-------|-------|
| Diver | starts with 1 salve, hp 100, speed 70 px/s, oxygen 100, drain 1.6/s, suffocation 8 hp/s, invulnerable 0.8 s after a hit |
| Knife | 14 damage, reach 18 px, cooldown 0.35 s |
| Harpoon | 18 damage, 220 px/s, cooldown 0.55 s |
| Armour / tank / lamp | damage x0.6 / oxygen +60 / light radius 48 -> 80 px, lamp also opens the deep gate |
| Recipe costs | harpoon 2 stone 1 kelp; armour 4 shell 1 kelp; tank 3 scrap 2 shell; lamp 2 scrap 1 pearl; ward 3 pearl 2 stone; salve 2 kelp |
| Salve | heals 35 |
| Jellyfish | hp 10, 8 damage, 100 points |
| Turtle | hp 40, 6 damage, disturb radius 28 px, chase speed 30 px/s, gives up after 2 s or 48 px from home, 4 s calm-down, 150 points |
| Shark | hp 36, 12 damage, sight 90 px, speed 64 px/s, territory radius 170 px around its spawn point (never chases beyond it), gives up after 3 s without sight or after 8 s of chasing (then ignores the diver for 4 s and swims back to its spawn area), keeps biting while in contact (no back-off) and every bite extends its chase to at least 3 s, 300 points |
| Squid | hp 24, sight 150 px, keeps 70-110 px from the diver, gushes an ink cloud every 2.4 s: launched at 95 px/s, decelerating to about 20, radius growing 4 -> 20 px over 1.2 s, total life 3 s; the diver inside a cloud takes 5 damage once per cloud and is inked 4.5 s (refreshes, does not stack); jets away at 140 px/s for 0.6 s when hit or when the diver is within 36 px, leaving a stationary cloud (radius 16, life 3 s); 250 points; Kelp Forest and Abyss only |
| Harpoon aim | 8-way along the diver's last non-zero movement direction; defaults to facing |
| Anglerfish | hp 30, 16 damage, lunge 150 px/s, 350 points |
| Treasure values | shell 20, stone 10, kelp 10, scrap 40, pearl 150 |
| Teppo movement | waiting: slow loops (about 25 px/s) around the lair; fighting: orbits the diver at 90-140 px at about 40 px/s; lunge every 7 s (5 s in phase 2): 0.6 s telegraph, 0.5 s dash at 170 px/s, 18 contact damage, then back to stalking |
| Rope spear | every 8 s (6 s in phase 2): 0.7 s windup with aim line, spear 240 px/s, leads the target by 100% (life 2.5 s, radius 7, 8 damage), attaches a rope on hit; tow: diver speed x0.3, harpoon disabled, Teppo tows at 50 px/s for 4 s then reels at 60 px/s; rope cut by 8 knife swings (stuns Teppo 1.5 s) or 28 damage to Teppo; the tide ward cancels at attach |
| Harpoon ammo | gun comes with 6 bolts; bolts recipe 1 stone 1 kelp for 5 bolts, cap 30; empty gun falls back to the knife |
| Teppo | hp 320, floor 10 (retreats at 10, `TEPPO.retreatHp`), rise speed 450 px/s; bolts: 3-spread, 10 damage, every 2.2 s (1.5 s in phase 2); tether every 9 s (6.5 s), pull 55 px/s, breaks after 36 damage, stun 2 s; contact reach 14 px; summons 2 sharks at phase 2 |
| Timing | Teppo warning at 3:45, arrival at 4:00, danger mood lingers 4 s |
| Score | depth 1 point/px of max depth; boss 5000 on retreat; on a win: health 10/hp, speed 20 per second under 5:00, pearl ending 10000, friend ending 3000 |
| Lair | pearl and cage about 120 px apart near the lair floor; freeing takes 1.5 s of held interact within 20 px of the cage |
| Enemy density | ZONE_TABLES enemy counts scaled by zone length, then times 0.6 (rounded up, minimum 1 where present) |

Oxygen is the pacing lever: a diver who never refills lasts about a minute, so air pockets shape the route.

### Rendering
Draw order: depth gradient background, parallax rock silhouettes, god rays, plants behind, terrain, nodes, enemies, diver, projectiles, plants in front, particles, darkness layer, HUD. Sprites are small pixel grids (arrays of strings indexed into a shared palette) rasterised once to offscreen canvases at load; left-facing variants by horizontal flip. The darkness layer is an offscreen 320x180 canvas filled with the zone's ambient colour at depth-dependent alpha, with radial gradients punched out by `destination-out` for each light, then drawn over the scene; a second additive pass tints coloured glows. God rays are slanted translucent bands whose length per screen column stops at the first solid tile below the surface, which gives overhang shadows without ray casting. Kelp is a chain of segments, each offset by `sin(time * speed + phase + segmentIndex * k)` scaled by height, so tips move most. Teppo is an original design: crowned, finned, serpent-tailed, with a glowing trident; no reference to any existing game's art.

Renderer interface: `createRenderer(canvas) -> { draw(state, screen, alpha), resize() }` where `screen` is main's UI state (title, playing, crafting with selection, paused, score with board and name entry).

### Audio
One `AudioContext`, created on the first key press. A look-ahead scheduler (25 ms timer, 100 ms horizon) drives three pattern sets, each on its own gain bus so moods crossfade by ramping gains over about 1.5 s: calm at 70 bpm (detuned sine pads, sparse pentatonic plucks, filtered noise wash), danger at 120 bpm (pulsing low saw, tom pattern, dissonant stabs), boss at 140 bpm (four-on-the-floor kick, offbeat hats, resonant-filter saw bassline, arpeggiated lead). All three stay in one key so crossfades do not clash. Sound effects are short oscillator or noise envelopes triggered from `SimEvent`s.

Audio interface: `createAudio() -> { resume(), setMood(mood), handle(events), toggleMute(): boolean }`.

### Scores
`localStorage` key `teppo.scores.v1`, JSON array of `{ name, score, outcome, date }`. Reads are validated field by field and anything invalid is dropped; all access is wrapped so a blocked store falls back to memory. Last used name under `teppo.name`.

### Testing
Vitest: world reachability across seeds, determinism (same seed and inputs give identical state), oxygen and suffocation, collection, each recipe, each enemy's trigger, tether break / ward / drag loss, victory, score formula, score store validation. One scripted full-run test steps a simple bot through five simulated minutes and asserts a terminal outcome with no exceptions. Playwright: load the built site, start a run, hold keys for a few seconds, assert no console errors and a non-blank canvas, save screenshots of title and gameplay. For the smoke test and for manual checking, `?seed=N` fixes the seed.

## Risks / Trade-offs

- Procedural music may sound thin → three buses with distinct tempo and timbre are the minimum; tune by ear after the first playable.
- Balance is guessed → every number lives in `config.ts`; the bot test only guards against soft-locks, not fun.
- Art drawn as code is slow to iterate → sprites stay tiny (diver 12x12, shark 24x12, Teppo about 40x56) and share one palette.
- Darkness could hide hazards unfairly → threats in the Abyss all glow.
