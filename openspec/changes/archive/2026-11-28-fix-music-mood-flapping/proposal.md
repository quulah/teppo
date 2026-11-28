## Why

Playtest: deep in the dive the tense music keeps dropping back to the calm surface music and returning a few seconds later, sometimes around Teppo's arrival. The tracks themselves are fine; the switching is wrong.

Cause, traced in the code:

- `updateMood` counts an anglerfish as a threat only while `hostile`, and an anglerfish is hostile only during its 0.5 s lunge. In the Abyss (the zone with the most anglerfish) the diver keeps passing them, so danger lasts about four seconds from each lunge, falls back to calm, and comes back with the next fish. Squid flip the same way as they gain and lose line of sight.
- The danger track restarts from step 0 every time its bus has gone silent, so each return plays the quiet intro again (`tension` rebuilds over 32 s). Repeated entries sound like a different song starting over, which makes the flapping more obvious.
- While Teppo is `rising` toward the diver after the four-minute timer, `encounterBegun` is false, so the mood stays calm or danger as he closes in, and only switches to boss once he arrives.
- The main specs disagree: `presentation` says boss music stays until the run ends, `teppo-encounter` says it returns to calm when Teppo retreats. The code follows `teppo-encounter`.

## What Changes

- Danger counts an anglerfish as a threat while the diver is within its trigger range in line of sight, not only during the lunge.
- Danger lingers longer after the last threat (tuned in `config.ts`), so a string of threats is one continuous danger passage.
- Returning to danger shortly after it faded resumes the danger track where it was instead of restarting the intro.
- The mood is boss from the moment Teppo starts rising, not only when he arrives.
- The `presentation` spec says boss music lasts until Teppo retreats; after that the mood is calm or danger as usual (matches `teppo-encounter` and the code).

Out of scope: new music, a depth-dependent calm variant, changing the HUD's Teppo bar (still shown from arrival).

## Capabilities

### Modified Capabilities

- `presentation`: Adaptive music.
- `teppo-encounter`: Teppo comes (mood while he rises).
