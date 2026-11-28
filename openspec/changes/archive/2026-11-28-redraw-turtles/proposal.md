## Why

Playtest: the turtles don't read as turtles. The current `turtleGrid()` in `src/render/sprites.ts` is an 18x14 single frame: a green ellipse with a diagonal stripe pattern (reads as a melon or a grenade), two small triangles pointing straight down under it (land legs, not flippers), a round blob for a head and no neck. It never animates or tilts, so it slides around like a stone, while sharks, squid and the big fish all swim.

## What Changes

- New side-view sea turtle sprite: domed carapace with plate (scute) markings and a lighter rim, pale underside, a head on a short neck with a beak and eye, a large paddle-shaped front flipper and a small rear flipper, and a stub tail.
- Swim animation: the front flipper sweeps down and back in a slow stroke while moving; a gentle drift pose when idle.
- The turtle tilts slightly with vertical movement and is mirrored by travel direction, like the sharks.
- A hostile turtle shows it: beak open and a warmer, angrier tint, so the snap is readable.

No behaviour change: same collision radius, speed and bite.

## Capabilities

### Modified Capabilities

- `presentation`: new requirements Recognisable turtles, Turtle animation and Hostile turtle look.
