Stages are delegation units. Stage 1 lands on `main` first; stages 2 and 3 run in parallel worktrees and touch disjoint files; stage 4 follows both.

## 1. Scaffold, simulation and playable skeleton

- [x] 1.1 Create `package.json` (scripts `dev`, `build`, `lint` = `tsc --noEmit && prettier --check .`, `test` = `vitest run`, `e2e` = `playwright test`), `tsconfig.json` (strict), `vite.config.ts`, `.prettierrc`, `.prettierignore`, `index.html`; install Vite, TypeScript, Vitest, Prettier
- [x] 1.2 `src/sim/types.ts`, `config.ts`, `rng.ts` per design.md's contract and balance table
- [x] 1.3 `src/sim/world.ts` with seeded generation and guaranteed channel; reachability test over 50 seeds
- [x] 1.4 `src/sim/step.ts`: movement and tile collision, oxygen, air pockets, collection, attack (knife, harpoon), damage and invulnerability, mood, outcomes, events
- [x] 1.5 `src/sim/enemies.ts`: jellyfish, turtle, shark, anglerfish
- [x] 1.6 `src/sim/crafting.ts` and `src/sim/score.ts`
- [x] 1.7 `src/sim/teppo.ts`: waiting, timed rise, bolts, tether, phase 2, stun, death
- [x] 1.8 `src/scores.ts` with validated, failure-tolerant storage
- [x] 1.9 `src/input.ts` and `src/main.ts`: fixed-step loop, screens (title, playing, crafting, paused, score with name entry), `?seed=N`
- [x] 1.10 Placeholder `src/render/renderer.ts` (flat rectangles, text HUD and menus) and `src/audio/audio.ts` (no-op) exposing the final interfaces from design.md
- [x] 1.11 Vitest specs listed under Testing in design.md, including determinism and the scripted full run
- [x] 1.12 `mise run lint`, `mise run test` and `mise run build` pass

## 2. Rendering (parallel with 3)

- [x] 2.1 Palette and sprite grids for diver, nodes, four enemies, projectiles, Teppo; rasterise once
- [x] 2.2 Integer scaling and letterboxing, camera follow clamped to the world
- [x] 2.3 Depth background, parallax silhouettes, terrain tiles with edge shading
- [x] 2.4 Swaying plants, bubbles, drifting particles, particles from `SimEvent`s
- [x] 2.5 Darkness layer with punched lights and coloured glows; god rays with overhang shadows
- [x] 2.6 HUD, title, pause, crafting menu, score screen with board and name entry
- [x] 2.7 Lint, tests and build pass; only `src/render/**` changed

## 3. Audio (parallel with 2)

- [x] 3.1 Context start on first key, master gain, mute
- [x] 3.2 Look-ahead scheduler and three mood buses with crossfade
- [x] 3.3 Calm, danger and boss pattern sets in one key
- [x] 3.4 Sound effects for every `SimEvent`
- [x] 3.5 Lint, tests and build pass; only `src/audio/**` changed

## 4. Browser smoke test and tuning

- [x] 4.1 Add Playwright, `playwright.config.ts` (builds and serves `dist/`), `e2e/smoke.spec.ts` per design.md; screenshots to `e2e/screenshots/` (git-ignored)
- [x] 4.2 `mise run e2e-setup` and `mise run e2e` pass in the sandbox
- [ ] 4.3 Play-test pass: adjust `config.ts` so a competent run lasts about five minutes (covered by stage 5)
- [x] 4.4 README with how to run and play

## 5. Playtest revisions (5a sim and 5b render run in parallel; 4.3 is covered here)

- [ ] 5a.1 World: 580 tiles deep, zone bounds and spawn counts scaled per design.md, air pocket spacing 800; reachability and bot tests still pass
- [ ] 5a.2 Deep gate at `WORLD.gateDepth`: player cannot move below it without the lamp; Teppo's timed rise unaffected; tests
- [ ] 5a.3 Shark and turtle behaviour (speed, damage, give-up, leash, calm-down), anglerfish damage, knife damage, recipe costs, starting salve per design.md; tests
- [x] 5b.1 Diver sprite redesign with kick animation, drawn so the glow does not wash it out
- [x] 5b.2 Gate presentation: black water beyond the gate depth, hint text when blocked
- [x] 5b.3 Title backdrop without stray world nodes behind the logo; HUD hidden or dimmed behind the crafting panel; terrain cache sized from the world dimensions
- [ ] 5.4 Merge, re-run lint, test, build, e2e; review screenshots
