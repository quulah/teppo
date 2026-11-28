## Why

The repository is empty. We want a small, replayable browser game — "Teppo from the Deeps" — playable start to finish in about five minutes: dive, gather, craft, survive, and face Teppo at the bottom.

## What Changes

- New static browser game: one continuous dive through three progressively deeper and darker zones.
- Gathering of five resources and a pausing crafting menu with six recipes that prepare the diver for the boss.
- Four minor threats (jellyfish, turtle, shark, anglerfish) and the boss Teppo, an original naga-like sea lord who tries to drag the diver into the Deeps.
- Pixel-art presentation at low internal resolution with a darkness-and-light pass, god rays and swaying plants.
- Procedural adaptive music with three moods (calm, danger, boss techno) and simple sound effects.
- Local top-10 scoreboard.
- Project tooling: mise tasks, unit tests on the simulation, a Playwright browser smoke test.

Out of scope: touch or mouse controls, online scores, save games, multiple levels, audio or image asset files.

## Capabilities

### New Capabilities

- `dive`: movement, oxygen, health, zones, gathering, minor threats, run start and end.
- `crafting`: recipes, the crafting menu, and the effects of crafted items.
- `teppo-encounter`: when Teppo appears, how he fights, how the run is won or lost against him.
- `presentation`: visuals, lighting, HUD, screens, music moods and sound effects.
- `scoreboard`: scoring formula, name entry, persistent local top 10.

### Modified Capabilities

None.

## Impact

New code only. Runtime dependencies: none. Development dependencies: TypeScript, Vite, Vitest, Prettier, Playwright. The Playwright test needs `cdn.playwright.dev`, `playwright.download.prss.microsoft.com` and `deb.debian.org` reachable from the sandbox.
