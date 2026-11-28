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
- [x] 4.3 Play-test pass: adjust `config.ts` so a competent run lasts about five minutes (covered by stage 5; accepted by the maintainer after play-testing)
- [x] 4.4 README with how to run and play

## 5. Playtest revisions (5a sim and 5b render run in parallel; 4.3 is covered here)

- [x] 5a.1 World: 580 tiles deep, zone bounds and spawn counts scaled per design.md, air pocket spacing 800; reachability and bot tests still pass
- [x] 5a.2 Deep gate at `WORLD.gateDepth`: player cannot move below it without the lamp; Teppo's timed rise unaffected; tests
- [x] 5a.3 Shark and turtle behaviour (speed, damage, give-up, leash, calm-down), anglerfish damage, knife damage, recipe costs, starting salve per design.md; tests
- [x] 5b.1 Diver sprite redesign with kick animation, drawn so the glow does not wash it out
- [x] 5b.2 Gate presentation: black water beyond the gate depth, hint text when blocked
- [x] 5b.3 Title backdrop without stray world nodes behind the logo; HUD hidden or dimmed behind the crafting panel; terrain cache sized from the world dimensions
- [x] 5.4 Merge, re-run lint, test, build, e2e; review screenshots

## 6. Eternal Teppo and the lair objectives (6a sim and UI plumbing first; then 6b render and 6c audio in parallel)

- [x] 6a.1 Teppo's health floors at 10 and he retreats for good (`gone`, projectiles and summoned sharks removed, `teppoRetreats` event, mood to calm, boss bonus awarded); remove the victory outcome and event; rise speed 450
- [x] 6a.2 Lair objectives: pearl and cage placed in the lair; claim only after retreat; pearl by touch, cage by holding interact 1.5 s; `claim` event and `pearl` / `friend` outcomes; scoring per design.md
- [x] 6a.3 Interact key F in input and main; score store validates the new outcomes
- [x] 6a.4 Enemy density factor 0.6; bot test updated to fight Teppo until he retreats, then claim the pearl; report bot outcomes per seed
- [x] 6b.1 Pearl, cage and murloc sprites; hints and progress ring; Teppo fades out on retreat; ending headlines on the score screen; board labels
- [x] 6c.1 Sounds for teppoRetreats and both claim endings; mood returns to calm after retreat
- [x] 6.4 Merge, lint, test, build, e2e, review screenshots

## 7. Second playtest (7a sim first; then 7b render and 7c audio in parallel)

- [x] 7a.1 Shark: max chase 6 s then 8 s calm-down, back off 2.5 s after a bite; tests
- [x] 7a.2 Squid enemy: kiting, ink projectile, `player.inked` timer, jet escape, zone tables, danger mood, events `inkSpit` and `inked`; tests
- [x] 7a.3 Harpoon aims along the last movement direction (8-way); crafting descriptions rewritten (harpoon says the attack key fires it; tide ward no longer names Teppo); craft notice text exposed for the HUD; tests
- [x] 7b.1 Squid and ink sprites; ink screen effect (fade darker, shrink light, ease out); ambient fish (schools, big fish, zone variety), render-only
- [x] 7b.2 Weapon icon in the HUD, start-of-run control reminder, crafting menu usage hints and craft-ready notice, title line and arrival warning without naming Teppo or a countdown
- [x] 7c.1 Sounds for ink spit and ink hit
- [x] 7.4 Merge, lint, test, build, e2e, review screenshots

## 8. Help overlay

- [x] 8.1 Help screen kind in `Screen`, H handling in main (open from title, playing, paused, crafting; close with H or Esc back to the previous screen; not while typing a name; no time jump on resume)
- [x] 8.2 Help panel and the 'H HELP' hints in render (HUD, title, pause, crafting); text without Teppo or the purpose of F
- [x] 8.3 Tests and a smoke-test step for opening and closing help

## 9. Third playtest (9a sim and 9b render in parallel; 9c after both)

- [x] 9a.1 Ink as expanding clouds (state list of clouds; hit once per cloud; jet leaves a cloud); shark territory and return home; shark timings eased per design.md; tests
- [x] 9b.1 Rotated sprite variants (nearest-neighbour, pixel-crisp): diver in a horizontal swimming pose that pitches with direction (head-first dives) with kick animation; squid mantle-first with pulse and trailing tentacles, vertical idle; harpoons along flight; sharks tilt
- [x] 9c.1 Ink cloud visuals (billowing black puffs, purple edge) and a gush sound
- [x] 9.4 Merge, lint, test, build, e2e, review screenshots

## 10. Hidden test code (after 9a, 9b and 9c have merged)

- [x] 10.1 Sim: cheat loadout function (all upgrades, ample materials, salves, ward uses, full health and oxygen, teleport to open water above the gate), `cheated` flag on the state, tests
- [x] 10.2 Main: code entry buffer (swallow keys after +, cancel on mismatch), skip board entry for cheated runs, test-run marker on the score screen; no mention in help, README or on-screen text

## 11. Varied terrain (render only)

- [x] 11.1 Eroded rock edges; zone-specific decoration on tops, sides and undersides of exposed rock (reef, moss and barnacles, basalt with glowing growths, carved lair ruins); faint light from glowing pieces; deterministic per world

## 12. Final-form tuning

- [x] 12.1 Sharks chew: no back-off after a bite, bites extend the chase to at least `chewTime` (3 s); tests
- [x] 12.2 Big fish in the Shallows and Kelp Forest redrawn as recognisable fish; shark jaw chomp animation while biting (skip the animation if it needs invasive changes)

## 13. Teppo redesign and harpoon ammunition (13a sim first; then 13b render and 13c audio in parallel; then release preparation)

- [x] 13a.1 Teppo prowls in the lair and orbits and lunges in the fight; tests
- [x] 13a.2 Rope spear (windup, projectile, attach), tow, rope hacking, reeling, ward at attach; harpoon disabled while tethered; tests
- [x] 13a.3 Harpoon ammunition: bolts count, gun comes with 6, bolts recipe, empty gun uses the knife; cheat loadout fills bolts; tests
- [x] 13b.1 Spear, rope, aim line and lunge telegraph visuals; Teppo's movement visuals; ammo in the HUD and crafting menu; help text mentions bolts
- [x] 13c.1 Sounds: spear throw, rope attach, rope snap, lunge telegraph
- [x] 13.4 Merge, lint, test, build, e2e, screenshots; release preparation (README, version, tag)

## 14. Small deed rewards

- [x] 14.1 `stats.deeds` and `SCORE.deeds` (upgrade 50, consumable 10, ropeCut 50) in sim; deeds in the breakdown and total; crafting and rope escapes add to it; tests
- [x] 14.2 'DEEDS' row on the score screen; the layout still fits with a full board; unit tests updated
