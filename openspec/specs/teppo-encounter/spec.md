# teppo-encounter Specification

## Purpose
How Teppo prowls, lunges, tows the diver on a rope spear, and retreats for good once driven off.

## Requirements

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

### Requirement: Teppo prowls
Before the encounter begins, Teppo SHALL swim slowly around the lair, so that he is a moving presence in the dark and not a fixture. Once the encounter begins he SHALL keep moving: stalking the diver in an orbit at a distance, and lunging.

#### Scenario: Waiting in the lair
- **WHEN** the diver is in or near the lair before the encounter begins
- **THEN** Teppo is seen moving about in the dark rather than standing still

#### Scenario: Stalking
- **WHEN** the encounter is under way and Teppo is not attacking
- **THEN** he circles the diver at a distance and closes in and out

#### Scenario: Lunge
- **WHEN** Teppo lunges
- **THEN** he first shows a short telegraph and then dashes at the diver, hurting the diver on contact, and then returns to stalking

### Requirement: Teppo's attacks
Teppo SHALL have a visible health bar and fight with trident bolts (a spread of projectiles), lunges, and a rope spear. Below half health he SHALL enter a second phase: faster attacks and summoned sharks.

#### Scenario: Second phase
- **WHEN** Teppo's health drops below half
- **THEN** he summons sharks once and his attack intervals shorten

### Requirement: The rope spear
Teppo SHALL throw a spear trailing a rope at the diver after a short windup that shows where it is aimed. The spear SHALL be a projectile that can be dodged and that stops at terrain. If it hits the diver it SHALL attach, and the diver SHALL be tethered to Teppo by the rope.

#### Scenario: Dodging the spear
- **WHEN** the diver moves out of the spear's path during or right after the windup
- **THEN** the spear misses and no rope attaches

#### Scenario: Speared
- **WHEN** the spear hits the diver
- **THEN** a rope connects Teppo and the diver and the diver is tethered

### Requirement: The tow
While tethered the diver SHALL swim at a fraction of normal speed, SHALL NOT be able to fire the harpoon, and SHALL be towed: Teppo SHALL swim around for a few seconds dragging the diver with him, and then reel the diver in. Attacking while tethered SHALL hack at the rope; enough hacks SHALL cut it, stunning Teppo briefly. The rope SHALL also break when the diver damages Teppo enough, or instantly by consuming a tide ward use at the moment it attaches. If the diver is reeled in to Teppo, the run SHALL end as dragged into the Deeps.

#### Scenario: Immobilised
- **WHEN** the diver is tethered and fires the attack key
- **THEN** the harpoon is not fired and the swing hacks at the rope

#### Scenario: Cutting the rope
- **WHEN** the tethered diver hacks at the rope enough times before being reeled in
- **THEN** the rope breaks and Teppo is stunned briefly

#### Scenario: Fight free
- **WHEN** the tethered diver deals the break threshold of damage to Teppo before reaching him
- **THEN** the rope breaks and Teppo is briefly stunned

#### Scenario: Tide ward saves the diver
- **WHEN** a rope attaches and the diver owns a tide ward with uses left
- **THEN** one use is consumed and the rope breaks immediately

#### Scenario: Dragged into the Deeps
- **WHEN** the tethered diver is reeled in to Teppo without breaking free
- **THEN** the run ends in defeat

### Requirement: Teppo cannot die
Teppo's health SHALL never fall below 10. When damage would take it to 10 or less he SHALL retreat into the dark: the tether breaks, his bolts and summoned sharks vanish, he disappears, and he SHALL NOT return for the rest of the run. The mood SHALL return to calm. The boss bonus SHALL be awarded at that moment. The run SHALL NOT end at the retreat.

#### Scenario: Teppo retreats
- **WHEN** the diver's damage brings Teppo to 10 health or less
- **THEN** Teppo retreats, his projectiles and summoned sharks are removed, the music returns to calm and the run continues

#### Scenario: Teppo never returns
- **WHEN** Teppo has retreated
- **THEN** no timed arrival, tether or bolt happens again in this run
