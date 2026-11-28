## Context

Mood is decided in the sim (`updateMood` in `src/sim/step.ts`) and played by `src/audio/music.ts`, which keeps one bus per mood and crossfades over 1.5 s. `main.ts` passes `state.mood` to audio every frame (forcing calm on the title and score screens).

## Decisions

### Threat test lives in one helper
Add `threatens(state, enemy): boolean` in `src/sim/enemies.ts` and use it from `updateMood`:

- shark, squid: `enemy.hostile` (unchanged).
- anglerfish: `enemy.hostile`, or distance to the diver below `ENEMIES.anglerfish.trigger` with line of sight. This covers the rest time between lunges while the diver is still at the lure.
- jellyfish, turtle: never (unchanged).

Considered: extending the anglerfish `hostile` flag itself. Rejected, because `hostile` drives its movement and alert sprite, and the bug is only about mood.

### Longer linger, not a hold timer
Raise `TIMING.dangerLinger` from 4 to 7 s. A minimum calm dwell was considered and rejected: the spec requires danger within two seconds of a chase, and a dwell would delay it. The linger alone removes the flip between closely spaced threats; the value is a tuning number to adjust in playtest.

### Resume the danger track instead of restarting it
In `music.ts`, a track that comes back within `RESUME_WINDOW` (8 s, a constant next to `CROSSFADE`) of going silent keeps its `step` and continues from the next step on the beat grid (`nextTime = now + 0.05`, `step` unchanged). After the window it restarts from 0 as today. This applies to every mood but matters for danger, whose tension builds with `step`. `audibleUntil` already records when the bus went silent; store that time instead of discarding it.

Also fix a small gap: when a track that is already fading out is faded again (danger to boss during a calm fade), `audibleUntil` is not extended to the new ramp's end, so scheduling can stop while the bus is still audible. Set `audibleUntil = max(audibleUntil, now + CROSSFADE + 0.3)` for every track that is fading out.

### Boss mood from rising to retreat
Add `bossMood(teppo)` in `src/sim/teppo.ts`: true for `rising`, `fighting` and `stunned`. `updateMood` uses it instead of `encounterBegun`. `encounterBegun` stays as it is for the HUD, so the bar and name still appear only on arrival.

## Testing

Vitest, in `tests/enemies.test.ts` and `tests/teppo.test.ts`:

- An anglerfish next to an idle diver: the mood stays danger across several lunge and rest cycles.
- The mood stays danger for `dangerLinger` after the last threat and is calm after it.
- When Teppo starts rising on the timer, the mood is boss on the next step, before he arrives.
- After Teppo retreats, the mood is calm (existing test kept).

The music resume rule needs a pure helper (`resumeStep(silentSince, now, step)`) so it can be tested in `tests/audio.test.ts` without an `AudioContext`.

Manual: dive through the Abyss on a fixed seed and listen; danger should hold through clusters of anglerfish and return to calm only in clear water.
