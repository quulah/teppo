# Teppo from the Deeps

Small browser game: TypeScript, Vite, Canvas2D, WebAudio, no runtime dependencies. Behaviour lives in the main specs under `openspec/specs/`; if a change is open under `openspec/changes/`, read its `design.md` before writing code.

- Tasks: `mise run install | dev | lint | test | build | e2e`. Lint, test and build must pass before a commit.
- `src/sim` is pure: no DOM, no `Date`, no `Math.random` (use `src/sim/rng.ts`), no imports from outside `src/sim`.
- `src/render` and `src/audio` read state and events, never mutate them.
- Every balance number lives in `src/sim/config.ts`. A literal tuning value anywhere else is a bug.
- No image or audio asset files; art and sound are generated in code.
- Commit scopes: `sim`, `render`, `audio`, `scores`, `ui`, `tooling`, `spec`.
- One OpenSpec change per feature or per playtest round, with its own proposal, small spec delta and short task list; archive it (`openspec archive <name>`) before starting the next. Do not keep one change open and append stages to it, and do not rewrite requirements in an open delta to follow later changes: a new behaviour is a new change. Anti-pattern from this project: `add-playable-game` stayed open through 14 stages (help overlay, Teppo redesign, ink, ammo, deeds and more), which made its task list a mix of history and plans and left no per-feature record.
