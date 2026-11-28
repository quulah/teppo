# dive Specification

## Purpose
How the diver moves, breathes, descends through the zones, gathers resources, meets minor threats and ends a run.

## Requirements

### Requirement: Keyboard swimming
The diver SHALL swim in eight directions with WASD or the arrow keys, attack with Space, open crafting with E, use a salve with Q, interact with F, pause with P or Escape, open help with H, and toggle mute with M. The diver SHALL NOT pass through terrain.

#### Scenario: Swim into a wall
- **WHEN** the player holds a direction key toward solid terrain
- **THEN** the diver stops at the terrain edge and can still slide along it

### Requirement: Continuous descent through three zones
The world SHALL be a single vertical dive site, wider than one screen and about fifty screens deep, divided top to bottom into the Shallows, the Kelp Forest and the Abyss, ending in Teppo's lair. A direct dive without gathering SHALL take about two minutes, so a run that gathers and crafts fills most of the five minutes. A traversable path from the surface to the lair SHALL always exist. The layout SHALL be generated from a seed, and the same seed SHALL produce the same world.

#### Scenario: Same seed, same world
- **WHEN** two runs are started with the same seed
- **THEN** terrain, resource nodes, air pockets and creature spawns are identical

#### Scenario: Path to the bottom
- **WHEN** a world is generated from any seed
- **THEN** the lair is reachable from the start position without breaking terrain

### Requirement: The deep gate
Near the bottom of the Abyss, the water SHALL be too dark to go further without the dive lamp. A diver without the dive lamp SHALL be unable to swim below the gate depth, the screen SHALL say why, and the lair SHALL only be reachable by swimming past the gate. Teppo's timed arrival SHALL NOT depend on the gate.

#### Scenario: No lamp
- **WHEN** a diver without the dive lamp swims down to the gate depth
- **THEN** the diver cannot go deeper and a hint says a dive lamp is needed

#### Scenario: With lamp
- **WHEN** a diver with the dive lamp swims down to the gate depth
- **THEN** the diver passes and can reach the lair

#### Scenario: Teppo comes to a diver stuck at the gate
- **WHEN** the run timer reaches the arrival time while the diver is above the gate
- **THEN** Teppo rises to the diver as usual

### Requirement: Oxygen
Oxygen SHALL drain continuously while diving. Air pockets placed through all zones SHALL refill it while the diver is inside one. At zero oxygen the diver SHALL lose health continuously until oxygen is regained.

#### Scenario: Refill at an air pocket
- **WHEN** the diver enters an air pocket with partial oxygen
- **THEN** oxygen rises rapidly to capacity

#### Scenario: Out of air
- **WHEN** oxygen reaches zero
- **THEN** health drains each second until the diver reaches air or dies

### Requirement: Gathering
The world SHALL contain collectable nodes for shell, stone, kelp, scrap and pearl. Swimming over a node SHALL collect it into the inventory and add its treasure value to the score. Scrap and pearl SHALL appear only from the Kelp Forest downward, pearl being the rarest.

#### Scenario: Collect a clam shell
- **WHEN** the diver touches a shell node
- **THEN** the node disappears, the shell count increases by one and the score increases

### Requirement: Minor threats
The game SHALL include jellyfish (drift, hurt on contact), turtles (passive until the diver comes close or hits them, then bite), sharks (patrol, chase the diver on sight, bite, then back off), anglerfish (Abyss only, lure light, lunge) and squid (Kelp Forest and Abyss, keep their distance and spit ink). Each SHALL be killable with the diver's attack and award score when killed. Taking damage SHALL grant the diver a short invulnerability window.

#### Scenario: Disturb a turtle
- **WHEN** the diver swims within the turtle's disturb radius
- **THEN** the turtle snaps at the diver, bites for light damage when in reach, but is slower than the diver

#### Scenario: Turtle gives up
- **WHEN** a hostile turtle has chased for a couple of seconds or the diver is outside its short leash
- **THEN** it stops, returns to its patch, and ignores the diver for a few seconds

#### Scenario: Shark attack
- **WHEN** a shark has line of sight to the diver within its sight range
- **THEN** it chases the diver and the game mood becomes danger

#### Scenario: Escaping a shark
- **WHEN** the diver swims away from a chasing shark
- **THEN** the shark is slower than the diver and gives up after losing sight for a few seconds

#### Scenario: Sharks do not chase forever
- **WHEN** a shark has chased for several seconds
- **THEN** it gives up and ignores the diver for a while, even with the diver in sight

#### Scenario: Chewing
- **WHEN** a shark is in contact with the diver
- **THEN** it keeps biting each time the diver's hit-immunity ends, without backing off, until it is killed, gives up, or the diver gets away

#### Scenario: Latched sharks do not give up mid-bite
- **WHEN** a shark has just bitten the diver
- **THEN** its chase timer is extended so it does not give up for at least a few seconds

#### Scenario: Sharks keep to their territory
- **WHEN** a shark gives up a chase or reaches the edge of its territory around where it started
- **THEN** it returns toward its starting area and patrols there

#### Scenario: Squid ink
- **WHEN** a squid has line of sight to the diver within its sight range
- **THEN** it keeps its distance and gushes an ink cloud toward the diver at intervals; the cloud travels, slows, expands and dissipates

#### Scenario: Inked
- **WHEN** the diver is inside an ink cloud
- **THEN** the diver takes light damage once per cloud and the screen darkens for a few seconds, shrinking the visible area around the diver

#### Scenario: Dodging ink
- **WHEN** the diver swims out of the path of a cloud
- **THEN** the cloud passes without effect

#### Scenario: Squid jets away
- **WHEN** the diver comes close to a squid or hits it
- **THEN** the squid jets away quickly and leaves a smaller ink cloud where it was

### Requirement: Attack
The diver SHALL start with a short-range knife. Attacks SHALL have a cooldown and face the diver's last horizontal direction. The harpoon gun, once crafted, SHALL replace the knife on the same attack key and fire in the direction the diver last swam, in any of eight directions.

#### Scenario: Aimed harpoon
- **WHEN** the diver with the harpoon gun swims upward and then attacks
- **THEN** the harpoon flies upward

#### Scenario: Knife hit
- **WHEN** the player attacks with an enemy inside the knife arc
- **THEN** the enemy takes damage and is knocked back

### Requirement: The lair objectives
Teppo's lair SHALL hold two objectives a little apart: the Pearl of Infinite Value, and a cage holding the murloc Brlrlrggh'h. Neither SHALL be claimable until Teppo has retreated. The diver claims the pearl by touching it, and frees Brlrlrggh'h by holding the interact key (F) within reach of the cage for a short time. Claiming either SHALL end the run at once, and the other SHALL then be lost.

#### Scenario: Too early
- **WHEN** the diver touches the pearl or holds interact at the cage while Teppo is still in the lair
- **THEN** nothing is claimed

#### Scenario: Take the pearl
- **WHEN** Teppo has retreated and the diver touches the pearl
- **THEN** the run ends in the pearl ending

#### Scenario: Free the murloc
- **WHEN** Teppo has retreated and the diver holds interact at the cage until the progress completes
- **THEN** the run ends in the friend ending

#### Scenario: Let go early
- **WHEN** the diver releases interact or leaves the cage's reach before the progress completes
- **THEN** the progress resets and the cage stays shut

### Requirement: Hidden test code
Typing the code +TEPPOISBEST (case-insensitive) during a dive SHALL give the diver every upgrade, ample materials, salves and ward uses, refill health and oxygen to the upgraded maximum, and move the diver to open water just above the deep gate. Once the leading + is typed, the following keys SHALL be treated as code input and not trigger other actions, and a wrong key SHALL cancel the entry silently. The code SHALL NOT appear in any in-game text, help or README. A run that used the code SHALL NOT be entered on the scoreboard and the score screen SHALL mark it as a test run.

#### Scenario: Typing the code
- **WHEN** the player types the code during a dive
- **THEN** the diver holds every upgrade and sits just above the gate with the dive lamp, and no menu or pause was triggered by the letters

#### Scenario: Wrong key
- **WHEN** the player types + followed by a key that does not continue the code
- **THEN** the entry is cancelled and nothing else happens

#### Scenario: Not on the board
- **WHEN** a run that used the code ends
- **THEN** the score screen marks it as a test run and the scoreboard is unchanged

### Requirement: Run end
A run SHALL end in death when health reaches zero, in defeat when Teppo drags the diver into the Deeps, or in a win when the diver claims a lair objective (pearl ending or friend ending). Every ending SHALL lead to the score screen, from which a new run starts with one key press.

#### Scenario: Death
- **WHEN** the diver's health reaches zero
- **THEN** the run ends and the score screen is shown

#### Scenario: Restart
- **WHEN** the player confirms on the score screen
- **THEN** a new run starts with a fresh seed, full health and oxygen, and an empty inventory

### Requirement: Anglerfish ambush
An anglerfish SHALL wind up for a short moment before each lunge, holding still apart from drawing back slightly. The lunge SHALL be aimed where the diver was when the windup began, and SHALL happen even if the diver leaves range during the windup. Damage, range, dash speed and rest SHALL be as before.

#### Scenario: Diver holds still
- **WHEN** the diver stays still within an anglerfish's reach
- **THEN** the anglerfish winds up, then lunges and hits the diver

#### Scenario: Diver reacts to the tell
- **WHEN** the diver swims sideways as soon as the windup begins
- **THEN** the lunge misses
