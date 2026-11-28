## Why

Playtest: crafting is not self-evident, even though the title screen mentions it. Players gather without noticing they could build something, and have no sense of how much of each resource the sea holds. The fix should point the way without solving it for them: no recipe list on the HUD, no arrows to resources.

## What Changes

- **Craft-ready cue.** When the diver first has enough to craft an upgrade they don't own, the HUD counts of that recipe's ingredients pulse with a soft glow and a small `E CRAFT` tag pulses beside the inventory. Opening the crafting menu acknowledges it and the pulse stops; it comes back only when another upgrade becomes affordable. Repeatable items (salve, bolts) never pulse, so kelp and stone don't glow all run.
- **Resource totals.** Each resource count reads `held/available`, for example `3/51`, where available is what the diver holds plus what is still uncollected in the sea. The second number is dimmer. It starts as the map's total (`0/51`); gathering raises only the first number (`4/51`), and the total drops only when the diver spends resources by crafting.

Out of scope: showing recipes or costs on the HUD, pointing at resources, changing recipes or resource counts.

## Capabilities

### Modified Capabilities

- `presentation`: new requirements Craft-ready cue, Acknowledging the cue and Resource totals.
