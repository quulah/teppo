## Context

The HUD inventory (`src/render/hud.ts`) is a bottom-left panel of 24 px slots: icon plus `x3`, dimmed at zero, then salves and (once crafted) ward charges. `canCraft` and `isOwned` live in `src/sim/crafting.ts`. Collected nodes are removed from `state.nodes`. The renderer gets `(state, screen, alpha)` every frame and already keeps its own per-entity memory (enemy angle tracks), which is the precedent for UI memory that is not game state.

## Decisions

### Which recipes cue
Only one-time upgrades the diver does not own: harpoon, armour, tank, lamp, ward. Salve and bolts are left out: with them in, kelp would pulse almost the whole run and the cue would become noise. That keeps the cue to the five moments that matter, which also answers the worry about too much glow with many resources.

### Acknowledging
A recipe is *noticed* once the crafting menu has been open while it was affordable. Pulsing set = affordable upgrades − noticed. If a noticed recipe stops being affordable (the diver spent the resources on something else), it is forgotten, so it cues again when it becomes affordable again.

The noticed set is presentation state and stays out of the sim: a small `craftCue` module in `src/render` holds it, updates it from `(state, screen)` each frame (adds affordable upgrades while `screen.kind === 'crafting'`, drops ones no longer affordable) and resets when a different `GameState` object arrives (new run). It derives affordability with the sim's `canCraft`, so recipe rules stay in one place. This keeps `render` from mutating state.

Considered: storing the acknowledgement in `GameState`. Rejected, because the sim would have to know about the menu, which is a screen.

### Look of the pulse
For each resource that is an ingredient of a pulsing recipe: the count text eases between `UI.text` and `UI.highlight`, and a soft halo (a filled panel at low alpha) breathes behind the slot, on a slow sine of about 1 Hz. No blinking: the oxygen and HP warnings blink, and the cue must not look like an alarm. A small `E CRAFT` label pulses in step at the right end of the inventory panel while anything pulses. Rate and alpha range are render constants in `hud.ts`, like the existing blink rate.

### Totals
`available(kind) = held + count of state.nodes with that kind`. Drawn as the held number in the normal colour followed by `/available` in `UI.dim`, replacing `x3`. Lair pearls count; nodes below the deep gate count too (the diver can reach them with the lamp). The total is derived each frame, so nothing is added to the sim.

With 3x5 glyphs (4 px advance) the widest label, `12/57`, is 20 px; slots widen from 24 to 32 px for the five resources. Salve and ward slots keep `x2` and 24 px. The panel grows to about 210 of 320 px, clear of the right-hand panel.

## Testing

- Unit tests on the `craftCue` logic with plain states: affordable upgrade pulses; opening the menu stops it; a second upgrade becoming affordable pulses only its ingredients; spending below cost and regaining re-cues; salve and bolts never cue; a new run clears the noticed set.
- Unit test on `available`: collecting keeps it constant, crafting lowers it by the cost.
- Visual check in the dev server: gather 2 stone and 1 kelp, see stone and kelp pulse with `E CRAFT`, open and close the menu, pulse gone.
