## ADDED Requirements

### Requirement: Pixel-art rendering
The game SHALL render at a fixed low internal resolution, scaled to the window by whole-number factors without smoothing, letterboxed and centred. All art SHALL be generated in code; no image files.

#### Scenario: Window resize
- **WHEN** the browser window is resized
- **THEN** the picture rescales to the largest whole-number factor that fits, with crisp pixels

### Requirement: Light and shadow
Ambient light SHALL fall with depth from bright in the Shallows to near black in the Abyss. Animated god rays SHALL slant down from the surface in the Shallows and SHALL be blocked by terrain overhangs. The diver SHALL carry a light; jellyfish, anglerfish lures, pearls and Teppo's trident SHALL glow. Everything outside light in deep water SHALL be visibly darkened.

#### Scenario: Entering the Abyss
- **WHEN** the diver is in the Abyss
- **THEN** only the areas around light sources are clearly visible

#### Scenario: Dive lamp
- **WHEN** the dive lamp is crafted
- **THEN** the diver's light radius is visibly larger

### Requirement: Legible diver
The diver SHALL read as a diver in silhouette against the lit water: head with mask, body, back tank, arms and fins, with a kicking animation while moving, and SHALL stay clearly visible inside their own light.

#### Scenario: Diver in the light
- **WHEN** the diver stands in the middle of the light glow
- **THEN** the diver's outline and mask remain distinct from the glow

### Requirement: Lair objectives and endings
The pearl SHALL glow brightly and the cage SHALL hold a visible murloc. When Teppo has retreated, a hint SHALL name each objective and its action. While interact is held at the cage a progress indicator SHALL fill. Teppo's retreat SHALL be visible as him fading into the dark. The score screen SHALL give each ending its own headline: the pearl ending that the diver is rich, the friend ending that Brlrlrggh'h is free and the diver has a friend for all eternity and is still poor.

#### Scenario: Teppo retreats
- **WHEN** Teppo retreats
- **THEN** he fades out of view and the objectives' hints appear

### Requirement: Living water
Kelp and other plants SHALL sway continuously, with fronds bending along their length. Bubbles SHALL rise from the diver and from air pockets, and drifting particles SHALL give a sense of depth and current.

#### Scenario: Idle scene
- **WHEN** the diver is still
- **THEN** plants, bubbles, particles and god rays keep moving

### Requirement: HUD and screens
During a dive the HUD SHALL show health, oxygen, depth, run time, score, inventory counts and, in the encounter, Teppo's health. The game SHALL have a title screen with controls and top scores, a pause overlay, the crafting menu, and a score screen stating how the run ended.

#### Scenario: Low oxygen warning
- **WHEN** oxygen falls below a quarter of capacity
- **THEN** the oxygen display flashes

### Requirement: Adaptive music
Music SHALL be synthesised at runtime in three moods: calm (slow, ambient) when nothing threatens; danger (faster, percussive, tense) while a shark or anglerfish is chasing the diver; boss (energetic techno) during the Teppo encounter. Moods SHALL crossfade without a hard cut, and danger SHALL linger a few seconds after the threat ends. Audio SHALL start only after the first key press, and M SHALL mute and unmute everything.

#### Scenario: Shark gives chase
- **WHEN** a shark starts chasing the diver
- **THEN** the music crossfades from calm to danger within two seconds

#### Scenario: Teppo arrives
- **WHEN** the encounter begins
- **THEN** the music crossfades to boss techno and stays there until the run ends

### Requirement: Sound effects
Collecting, attacking, hitting, taking damage, crafting, low oxygen, Teppo's arrival, Teppo's retreat, each win ending and defeat SHALL each have a distinct synthesised sound.

#### Scenario: Collect sound
- **WHEN** the diver collects a resource
- **THEN** a short pickup sound plays unless muted
