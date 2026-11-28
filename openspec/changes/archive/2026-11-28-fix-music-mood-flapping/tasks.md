## 1. Sim

- [x] 1.1 `threatens()` in `src/sim/enemies.ts`; anglerfish counts within trigger range in line of sight
- [x] 1.2 `bossMood()` in `src/sim/teppo.ts`; `updateMood` uses both helpers
- [x] 1.3 `TIMING.dangerLinger` to 7 s in `src/sim/config.ts`
- [x] 1.4 Tests: anglerfish keeps danger across lunges, linger length, boss while rising, calm after retreat

## 2. Audio

- [x] 2.1 Resume a track within `RESUME_WINDOW` of going silent instead of restarting it; pure `resumeStep` helper with a test
- [x] 2.2 Extend `audibleUntil` for every track that is fading out

## 3. Check

- [x] 3.1 `mise run lint`, `test`, `build`
- [x] 3.2 Listen to an Abyss dive and a timed Teppo arrival (left to playtest; archived on request)
