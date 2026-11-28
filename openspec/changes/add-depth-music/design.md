## Context

`updateMood` (`src/sim/step.ts`) sets `state.mood` to `calm | danger | boss` from `threatens()`, `bossMood()` and `TIMING.dangerLinger`. `main.ts` passes it to `audio.setMood`, forcing `calm` on the title and score screens. `createMusic` (`src/audio/music.ts`) builds one `PatternSet` per mood (`calm.ts`, `danger.ts`, `boss.ts`), each on its own gain bus, schedules only audible tracks, crossfades over `CROSSFADE` and resumes a track brought back within `RESUME_WINDOW`. Zones come from `ZONES` in `config.ts` and `zoneAt(world, y)`.

## Decisions

### Depth is a separate value from mood
`Mood` keeps its three values and its meaning; depth is a second input. Add `MusicDepth = 'shallows' | 'kelp' | 'abyss'` and `state.musicDepth`, updated in `updateMood`. The lair maps to `abyss`. Mixing depth into `Mood` (`calm-kelp` and so on) was considered and rejected: every test and spec that reads `state.mood === 'calm'` would have to change, and danger and boss do not vary by depth.

### Border hysteresis in the sim
`state.musicDepth` changes only once the diver is `TIMING.depthMusicMargin` px (about two tiles, 32 px) past a zone border, going either way. A diver bobbing on the border keeps the track they had. This is a tuning number, so it lives in `config.ts` with `dangerLinger`, and the sim stays the single source of what the music should be.

### Tracks
`createMusic` takes a track key instead of a mood: `calm-shallows | calm-kelp | calm-abyss | danger | boss`. `setMusic(mood, depth)` on `Audio` picks `danger` or `boss` when the mood says so, else `calm-<depth>`. The scheduler, buses, crossfade and resume logic stay as they are, now over five tracks; silent tracks are not scheduled, so the extra two cost nothing while quiet.

- `calm-shallows`: the current `calm.ts`, unchanged.
- `calm-kelp` (`kelp.ts`): same key (D minor) so the crossfade blends, about 60 BPM, lower and darker pads (lower lowpass, minor chords without the lifted sus), sparser plucks with a longer, darker echo, a slow swell.
- `calm-abyss` (`abyss.ts`): about 60 BPM, a low drone on D with a slow filter sweep, a soft heartbeat-like pulse (two low sine thumps per bar), and an occasional distant high ping. Clearly not danger: no percussion grid, no bass line.

All sound is synthesised with the helpers in `synth.ts`; no assets.

### Screens
`main.ts` passes `calm`/`shallows` on the title and score screens; elsewhere `state.mood`/`state.musicDepth`.

## Testing

- Vitest on the sim: `musicDepth` starts `shallows`, becomes `kelp` and `abyss` as the diver descends past each border plus the margin, does not change while the diver moves within the margin around a border, and the lair reports `abyss`.
- Vitest on the pure track choice (`trackFor(mood, depth)`): danger and boss win at every depth; calm picks the depth track.
- Listening check: a full dive from the surface to the lair, with and without threats along the way, and bobbing on the Shallows/Kelp border.
