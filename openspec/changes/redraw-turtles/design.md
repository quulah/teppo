## Context

Turtles are drawn by `entities.ts` through the generic `sprites.enemies[kind]` branch: frames cycle at 5 fps, mirrored by `enemy.facing`, never rotated. Sharks and squid use `buildRotated` and an eased `track.angle`. The big fish (`fish.ts`, `fish-sprites.ts`) show the look the turtle should match: clear silhouette, outline, 2-3 tones per part.

## Decisions

### Sprite
`turtleFrames(open: boolean): string[][]` in `sprites.ts`, replacing `turtleGrid()`. About 22x14, facing right:

- Carapace: a dome (flat underside, high back) in `t`, ringed by a one-pixel lighter rim on the lower edge; scutes drawn as a row of three to four rounded plates with dark `T` seams, not a repeating diagonal.
- Plastron: one row of a pale cream under the shell.
- Head: in front of the shell, slightly lower, on a one-to-two-pixel neck; a hooked beak and a single dark eye with a highlight pixel. Skin in `S` with a few darker spots.
- Front flipper: long, paddle-shaped, attached near the front of the shell. Three stroke frames: raised forward, level, swept down and back.
- Rear flipper: small, near the tail, a little out of phase with the front one.
- Outline via `g.outline()` as today.

`open` drops the lower beak by one pixel. New palette keys only if `S`, `t`, `T` cannot cover the plastron and spots; colours go in `palette.ts`.

### Animation and orientation
Build the turtle like the shark: `rotating.turtle = { calm, alert }` via `buildRotated`, with a small step count and a tilt clamp around 20 degrees (the shark's tilt code is the model; share it if it fits). Frame from the stroke cycle while moving faster than the existing idle-speed threshold; when idle, hold the level frame and let the flipper drift slowly. Stroke rate as a render constant next to the other animation rates.

Alert set: beak open and a warm swap (shell and skin towards orange-brown), not the generic red `ALERT_SWAP` if that makes it look like a different creature.

### No sim changes
Everything is in `src/render`. The turtle's `radius` in `config.ts` is untouched; the sprite may be a little wider than the collision circle, as the shark is.

## Testing

A render test like `render-fish.test.ts`: the grids have the expected size, every frame is non-empty, the head is on the facing side (rightmost opaque column is in the head rows), and the open frame differs from the closed one only around the beak. Visual check in the dev server on a fixed seed in the Shallows and the Kelp Forest, calm and hostile.
