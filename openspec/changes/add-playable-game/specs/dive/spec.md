## ADDED Requirements

### Requirement: Keyboard swimming
The diver SHALL swim in eight directions with WASD or the arrow keys, attack with Space, open crafting with E, use a salve with Q, pause with P or Escape, and toggle mute with M. The diver SHALL NOT pass through terrain.

#### Scenario: Swim into a wall
- **WHEN** the player holds a direction key toward solid terrain
- **THEN** the diver stops at the terrain edge and can still slide along it

### Requirement: Continuous descent through three zones
The world SHALL be a single vertical dive site, wider than one screen and many screens deep, divided top to bottom into the Shallows, the Kelp Forest and the Abyss, ending in Teppo's lair. A traversable path from the surface to the lair SHALL always exist. The layout SHALL be generated from a seed, and the same seed SHALL produce the same world.

#### Scenario: Same seed, same world
- **WHEN** two runs are started with the same seed
- **THEN** terrain, resource nodes, air pockets and creature spawns are identical

#### Scenario: Path to the bottom
- **WHEN** a world is generated from any seed
- **THEN** the lair is reachable from the start position without breaking terrain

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
The game SHALL include jellyfish (drift, hurt on contact), turtles (passive until the diver comes close or hits them, then bite), sharks (patrol, chase the diver on sight, bite) and anglerfish (Abyss only, lure light, lunge). Each SHALL be killable with the diver's attack and award score when killed. Taking damage SHALL grant the diver a short invulnerability window.

#### Scenario: Disturb a turtle
- **WHEN** the diver swims within the turtle's disturb radius
- **THEN** the turtle turns hostile and bites when in reach

#### Scenario: Shark attack
- **WHEN** a shark has line of sight to the diver within its sight range
- **THEN** it chases the diver and the game mood becomes danger

### Requirement: Attack
The diver SHALL start with a short-range knife. Attacks SHALL have a cooldown and face the diver's last horizontal direction.

#### Scenario: Knife hit
- **WHEN** the player attacks with an enemy inside the knife arc
- **THEN** the enemy takes damage and is knocked back

### Requirement: Run end
A run SHALL end in death when health reaches zero, in defeat when Teppo drags the diver into the Deeps, or in victory when Teppo is defeated. Every ending SHALL lead to the score screen, from which a new run starts with one key press.

#### Scenario: Death
- **WHEN** the diver's health reaches zero
- **THEN** the run ends and the score screen is shown

#### Scenario: Restart
- **WHEN** the player confirms on the score screen
- **THEN** a new run starts with a fresh seed, full health and oxygen, and an empty inventory
