# Teppo from the Deeps

Small browser game: TypeScript, Vite, Canvas2D, WebAudio, no runtime dependencies. Design and behaviour live in `openspec/`; read the active change's `design.md` before writing code.

- Tasks: `mise run install | dev | lint | test | build | e2e`. Lint, test and build must pass before a commit.
- `src/sim` is pure: no DOM, no `Date`, no `Math.random` (use `src/sim/rng.ts`), no imports from outside `src/sim`.
- `src/render` and `src/audio` read state and events, never mutate them.
- Every balance number lives in `src/sim/config.ts`. A literal tuning value anywhere else is a bug.
- No image or audio asset files; art and sound are generated in code.
- Commit scopes: `sim`, `render`, `audio`, `scores`, `ui`, `tooling`, `spec`.
