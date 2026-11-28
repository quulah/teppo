## Context

`updateEnemies` (`src/sim/enemies.ts`) runs the anglerfish in two states on `enemy.hostile` and `enemy.timer`: resting (timer = rest left) and lunging (timer = lunge time left, `vel` set toward the diver when triggered). `ENEMIES.anglerfish` holds `trigger: 64`, `lungeSpeed: 150`, `lungeTime: 0.5`, `rest: 1.4`. The renderer draws it through the generic creature branch (calm/alert frames by `hostile`), and `lighting.ts` grows the lure light from 40 to 52 while hostile. Teppo's lunge already has a windup with a `lungeWindup` event and a flare, which is the pattern to follow.

## Decisions

### Windup as its own phase
Add `windup: number` to `Enemy` (seconds of windup left; 0 when not winding up; unused by other kinds). On trigger (rest over, diver within `trigger`, line of sight), the anglerfish sets `windup = ENEMIES.anglerfish.windup` and stores the lunge direction in `vel` right away, and pushes `{ type: 'anglerWindup', pos }`. While `windup > 0` it does not move except for a slow drift backwards (`windupRecoil` px/s, against `vel`), and is not `hostile`. When the windup ends it becomes `hostile` with `timer = lungeTime`, exactly as the lunge starts today.

Locking the aim at the start of the windup is what makes the tell fair: the diver (70 px/s) moves about 25 px during a 0.35 s windup, more than the two radii combined (11 px). Re-aiming at the end was considered and rejected, because then the tell would warn but not help.

The windup always finishes once started, even if the diver leaves range; the fish committed. Taking a hit during the windup stuns it as any hit does, and the windup carries on after the stun.

New config in `ENEMIES.anglerfish`: `windup: 0.35`, `windupRecoil: 12`. The previous helper `threatens()` already counts an anglerfish whose diver is in range, so danger music starts at the windup with no change.

### Look
- New angler frame with the mouth open (lower jaw dropped a pixel or two, teeth showing), used during the windup and the dash.
- Lure light grows and brightens over the windup (lerp from 40 to about 60 by `1 - windup / windupTime`), then holds at the dash size.
- `lighting.ts` and `entities.ts` read `enemy.windup`; render still never mutates state.

### Sound
`anglerWindup` gets a short, soft synthesised cue in `sfx.ts`: a rising glassy blip, quieter than Teppo's windup, so a cluster of anglerfish does not get noisy. Uses the existing `tone` helper.

## Testing

Vitest in `tests/enemies.test.ts`:

- An anglerfish triggered by an idle diver emits `anglerWindup`, stays put (apart from the recoil) for `windup`, then dashes and hits.
- A diver who swims perpendicular to the line as soon as the windup starts is not hit.
- The windup finishes and the dash happens even if the diver leaves range during the windup.
- The existing anglerfish test is adjusted for the extra windup time.

Visual and audio check in the Abyss on a fixed seed.
