## ADDED Requirements

### Requirement: Craft-ready cue
When the diver can afford an upgrade they do not own, the HUD counts of that upgrade's ingredients SHALL pulse with a soft glow, and a small `E CRAFT` label SHALL pulse beside the inventory. The pulse SHALL be gentle and SHALL NOT blink like the health and oxygen warnings. Repeatable items (salve and bolts) SHALL NOT cause a pulse. The HUD SHALL NOT show recipes or costs.

#### Scenario: First harpoon
- **WHEN** the diver has gathered 2 stone and 1 kelp and owns no harpoon gun
- **THEN** the stone and kelp counts pulse and `E CRAFT` pulses beside the inventory

#### Scenario: Salves only
- **WHEN** the diver holds enough kelp for a salve but cannot afford any new upgrade
- **THEN** nothing pulses

### Requirement: Acknowledging the cue
Opening the crafting menu SHALL stop the pulse for every upgrade affordable at that moment. The pulse SHALL return only for an upgrade that becomes affordable without having been seen in the menu, or that stopped being affordable and became affordable again.

#### Scenario: Seen in the menu
- **WHEN** the player opens the crafting menu and closes it without crafting
- **THEN** the pulse stops

#### Scenario: Another upgrade
- **WHEN** the pulse has been acknowledged and the diver gathers enough for a different upgrade
- **THEN** only that upgrade's ingredient counts pulse

### Requirement: Resource totals
Each resource count on the HUD SHALL show what the diver holds and, dimmer, how many are available: the number held plus the number still uncollected anywhere in the sea, written as `held/available`. Collecting a resource SHALL raise the held number and leave the available number unchanged; spending resources on crafting SHALL lower both.

#### Scenario: Start of a run
- **WHEN** a run starts
- **THEN** each resource reads `0/` followed by how many of it are in the sea

#### Scenario: Collecting
- **WHEN** the diver collects a shell
- **THEN** the shell count goes up by one and its total stays the same

#### Scenario: Crafting
- **WHEN** the diver crafts shell armour with 4 shell and 1 kelp
- **THEN** the shell count and total both drop by 4, and the kelp count and total both drop by 1
