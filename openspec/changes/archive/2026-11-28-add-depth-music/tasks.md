## 1. Sim

- [x] 1.1 `MusicDepth` type and `state.musicDepth`; `TIMING.depthMusicMargin` in `config.ts`
- [x] 1.2 `updateMood` sets `musicDepth` with the border margin; lair maps to `abyss`
- [x] 1.3 Tests: depth follows the descent, holds within the margin, lair is `abyss`

## 2. Audio

- [x] 2.1 `createMusic` over track keys; pure `trackFor(mood, depth)` with a test; `setMusic(mood, depth)` from `main.ts`
- [x] 2.2 `kelp.ts`: slower, gloomier calm track
- [x] 2.3 `abyss.ts`: low drone, heartbeat pulse, distant pings

## 3. Check

- [x] 3.1 `mise run lint`, `test`, `build`; listen to a full dive with and without threats and bob on a border
