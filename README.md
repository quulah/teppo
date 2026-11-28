# Teppo from the Deeps

A small browser game: dive, gather what you can, and see what waits in the deeps. Written in TypeScript with Vite, Canvas2D and WebAudio; art and sound are generated in code.

## Running

Tasks run through `mise`:

- `mise run install`: install dependencies
- `mise run dev`: start the Vite dev server
- `mise run test`: run unit tests
- `mise run lint`: type-check and check formatting
- `mise run e2e-setup`: install Chromium for Playwright (once)
- `mise run e2e`: build and run the browser smoke test; screenshots land in `e2e/screenshots/`
- `mise run build`: type-check and build into `dist/`

Add `?seed=N` to the URL to fix the world seed.

## Controls

| Key           | Action                   |
| ------------- | ------------------------ |
| WASD / arrows | Swim                     |
| Space         | Attack (aim by swimming) |
| E             | Craft                    |
| Q             | Use salve                |
| F (hold)      | Interact                 |
| P / Esc       | Pause                    |
| M             | Mute                     |
| H             | Help (pauses)            |

## Design

Design and behaviour live in `openspec/`.
