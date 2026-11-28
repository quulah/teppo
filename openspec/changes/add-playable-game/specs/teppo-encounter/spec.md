## ADDED Requirements

### Requirement: Teppo comes
Teppo SHALL wait in the lair at the bottom of the dive site. The encounter SHALL begin when the diver enters the lair, or when the run timer reaches four minutes, whichever is first; in the latter case Teppo SHALL rise to the diver wherever they are. The player SHALL be warned shortly before the timed arrival. Once the encounter begins the mood SHALL be boss until the run ends.

#### Scenario: Reaching the lair
- **WHEN** the diver enters the lair before four minutes
- **THEN** the encounter begins immediately

#### Scenario: Teppo runs out of patience
- **WHEN** the run timer reaches four minutes and the encounter has not begun
- **THEN** Teppo travels to the diver and the encounter begins there

### Requirement: Teppo's attacks
Teppo SHALL have a visible health bar and fight with trident bolts (a spread of projectiles) and a drag (a tether that pulls the diver toward him). Below half health he SHALL enter a second phase: faster attacks and summoned sharks.

#### Scenario: Second phase
- **WHEN** Teppo's health drops below half
- **THEN** he summons sharks once and his attack intervals shorten

### Requirement: The drag
While tethered the diver SHALL be pulled toward Teppo. The tether SHALL break when the diver damages Teppo enough during it, or instantly by consuming a tide ward charge. If the tethered diver reaches Teppo, the run SHALL end as dragged into the Deeps.

#### Scenario: Fight free
- **WHEN** the tethered diver deals the break threshold of damage to Teppo before reaching him
- **THEN** the tether breaks and Teppo is briefly stunned

#### Scenario: Tide ward saves the diver
- **WHEN** a tether attaches and the diver owns a tide ward with charges left
- **THEN** one charge is consumed and the tether breaks immediately

#### Scenario: Dragged into the Deeps
- **WHEN** the tethered diver reaches Teppo without breaking free
- **THEN** the run ends in defeat

### Requirement: Victory
Reducing Teppo's health to zero SHALL end the run in victory and award the boss bonus.

#### Scenario: Teppo defeated
- **WHEN** Teppo's health reaches zero
- **THEN** the run ends in victory and the score includes the boss bonus
