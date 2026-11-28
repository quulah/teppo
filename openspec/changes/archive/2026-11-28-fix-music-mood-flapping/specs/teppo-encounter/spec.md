## MODIFIED Requirements

### Requirement: Teppo comes
Teppo SHALL wait in the lair at the bottom of the dive site. The encounter SHALL begin when the diver enters the lair, or when the run timer reaches four minutes, whichever is first; in the latter case Teppo SHALL rise to the diver wherever they are. The player SHALL be warned shortly before the timed arrival. The mood SHALL be boss from the moment Teppo starts rising or the encounter begins, until he retreats or the run ends.

#### Scenario: Reaching the lair
- **WHEN** the diver enters the lair before four minutes
- **THEN** the encounter begins immediately

#### Scenario: Teppo runs out of patience
- **WHEN** the run timer reaches four minutes and the encounter has not begun
- **THEN** Teppo travels to the diver and the encounter begins there

#### Scenario: Music while Teppo rises
- **WHEN** Teppo starts rising toward the diver
- **THEN** the mood is boss at once, before he arrives
