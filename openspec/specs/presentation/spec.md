# presentation Specification

## Purpose
How the game looks and sounds: pixel art, light and shadow, ambient life, the interface, help, music and effects.

## Requirements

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
The pearl SHALL glow brightly and the cage SHALL hold a visible murloc. When Teppo has retreated, a hint SHALL name each objective, its action, what it gives (untold riches for the pearl, eternal friendship for Brlrlrggh'h) and what it costs (the other objective is lost). While interact is held at the cage a progress indicator SHALL fill. Teppo's retreat SHALL be visible as him fading into the dark. The score screen SHALL give each ending its own headline: the pearl ending that the diver has untold riches and no one to share them with, the friend ending that Brlrlrggh'h is free, the friendship is eternal and the pearl is left behind. The endings SHALL end the run without further choices or scenes.

#### Scenario: Teppo retreats
- **WHEN** Teppo retreats
- **THEN** he fades out of view and the objectives' hints appear

#### Scenario: Reading the choice
- **WHEN** Teppo has retreated and the diver is near the pearl or the cage
- **THEN** the hint names the reward (untold riches, or eternal friendship) and says the other objective will be lost

### Requirement: Orientation and animation
Moving creatures SHALL be drawn rotated toward their direction of travel, so movement looks natural. The diver SHALL swim in a horizontal pose that tilts up and down with the swim direction, up to head-first straight down or up, and SHALL flip left and right; the kick animation SHALL speed up with movement. Squid SHALL point mantle-first along their travel direction with trailing tentacles and a pulsing jet animation, and SHALL hang near-vertically with drifting tentacles when idle. Harpoons SHALL point along their flight direction. Sharks SHALL tilt slightly with their vertical movement. Rotated sprites SHALL stay crisp pixel art with no smoothing.

#### Scenario: Diving head-first
- **WHEN** the diver swims straight down
- **THEN** the diver is drawn head down

#### Scenario: Harpoon in flight
- **WHEN** a harpoon is fired upward
- **THEN** it is drawn pointing upward

### Requirement: Varied terrain
Terrain SHALL NOT look like a grid of identical blocks. Rock edges SHALL be irregular and eroded rather than straight tile outlines, and exposed surfaces SHALL carry decoration that varies by zone: sunlit reef in the Shallows (branching, brain and fan coral, anemones, sand), mossy rock with kelp holdfasts, barnacles and tubeworms in the Kelp Forest, dark basalt with glowing mushrooms and crystals in the Abyss, and carved, ruined stone with faint glowing runes in the lair. Decoration SHALL be deterministic for a given world, SHALL NOT change collisions, and SHALL stay crisp pixel art. Glowing decoration SHALL light its surroundings faintly.

#### Scenario: Reef in the Shallows
- **WHEN** the diver swims past the top of a rock ledge in the Shallows
- **THEN** coral and anemones grow on the ledge and its edge is irregular

#### Scenario: Same world, same terrain
- **WHEN** a world is drawn twice from the same seed
- **THEN** the terrain looks identical

### Requirement: Recognisable big fish
Big fish in the Shallows and Kelp Forest SHALL be drawn as clearly recognisable fish: a fish-shaped body with a tail fin, a dorsal fin, an eye, a gill line and markings, in colours that stand out from the water. The deep ghost fish with a lure MAY stay as it is. Big fish SHALL be mirrored by travel direction and tilt slightly with vertical movement.

#### Scenario: Big fish in the Shallows
- **WHEN** a big fish swims past in the Shallows
- **THEN** it reads at a glance as a fish with a tail, fins and an eye

### Requirement: Shark chewing
A shark in contact with the diver SHALL show a chomping jaw animation while it bites.

#### Scenario: Latched shark
- **WHEN** a shark is biting the diver
- **THEN** its jaw visibly opens and closes

### Requirement: Ambient wildlife
Each zone SHALL be populated with harmless fish that swim around without interacting: schools of small fish that scatter when the diver comes near and regroup afterwards, and some larger, slow fish. The species and colours SHALL vary by zone. Fish SHALL stay in open water and SHALL NOT affect gameplay.

#### Scenario: Swimming through a school
- **WHEN** the diver swims into a school of fish
- **THEN** the fish scatter away from the diver and regroup later

### Requirement: Mystery
Before Teppo appears, the game SHALL NOT name him, describe his attacks or announce when he will arrive; hints about the deep SHALL be ominous but vague. His name MAY appear once he does.

#### Scenario: Title and warning
- **WHEN** the title screen is shown or the arrival warning fires
- **THEN** the text suggests something waits in the deep without naming Teppo or showing a countdown

### Requirement: Help overlay
Pressing H SHALL open a help overlay listing every key binding and a few spoiler-free tips, and the simulation SHALL pause while it is open. H or Escape SHALL close it and return to the screen it was opened from. H SHALL work from the title, during a dive, while paused and in the crafting menu, but SHALL NOT interrupt typing a name. A short 'H HELP' hint SHALL be visible on the title, in the HUD, and on the pause and crafting screens. The help text SHALL NOT name Teppo or reveal what the interact key is for.

#### Scenario: Help during a dive
- **WHEN** the player presses H during a dive
- **THEN** the game pauses and the key bindings are shown

#### Scenario: Closing help
- **WHEN** the player presses H or Escape in the help overlay
- **THEN** the overlay closes and the dive resumes where it was, without a time jump

#### Scenario: Typing a name
- **WHEN** the player types a name on the score screen
- **THEN** the letter H is added to the name and does not open help

### Requirement: Rope and spear
Teppo's spear SHALL be a visible glowing projectile with a rope trailing behind it, a windup SHALL show a thin glowing aim line from Teppo toward the diver, and an attached rope SHALL be drawn taut between Teppo and the diver and sag or whip with the tow. Hacking SHALL show the rope fraying. Teppo's lunge SHALL show a telegraph such as his eyes and trident flaring.

#### Scenario: Windup
- **WHEN** Teppo winds up the rope spear
- **THEN** an aim line is visible before the spear is thrown

### Requirement: Weapon feedback
The HUD SHALL show the diver's current weapon and, for the harpoon gun, the bolts left. At the start of a run a brief control reminder SHALL be shown, and the crafting menu SHALL show how each upgrade is used.

#### Scenario: First seconds of a dive
- **WHEN** a run starts
- **THEN** a short control reminder is visible and fades after several seconds

### Requirement: Squid ink
While inked the screen SHALL fade to near-black beyond a small hazy area around the diver: close by is seen as through a haze, farther away is almost completely black, so distant creatures such as sharks cannot be seen. The effect SHALL ease in, and ease back as the effect ends. Ink SHALL be drawn as a billowing cloud of black puffs that gushes from the squid, grows as it drifts and dissipates, clearly visible against the water and with a faint purple edge.

#### Scenario: Sharks in the dark
- **WHEN** the diver is inked and a shark is outside the hazy area
- **THEN** the shark is not visible until it comes close

#### Scenario: Ink wears off
- **WHEN** the ink effect ends
- **THEN** the screen eases back to normal over about a second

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
Music SHALL be synthesised at runtime in three moods: calm when nothing threatens; danger (faster, percussive, tense) while a shark, squid or anglerfish threatens the diver; boss (energetic techno) from the moment Teppo comes for the diver until he retreats. Calm music SHALL depend on the diver's depth: slow and ambient in the Shallows, slower and gloomier in the Kelp Forest, and dark, low and pulsing in the Abyss and the lair. Moods and depth tracks SHALL crossfade without a hard cut. A diver staying close to a zone border SHALL NOT make the calm music switch back and forth. Danger SHALL linger until no threat has been present for several seconds, so that passing a string of threats gives one continuous danger passage rather than switching back and forth. A track that returns shortly after fading SHALL continue where it left off rather than restart from its opening. Audio SHALL start only after the first key press, and M SHALL mute and unmute everything.

#### Scenario: Shark gives chase
- **WHEN** a shark starts chasing the diver
- **THEN** the music crossfades from calm to danger within two seconds

#### Scenario: Swimming past anglerfish
- **WHEN** the diver swims through the Abyss past several anglerfish a few seconds apart
- **THEN** the music stays danger throughout and does not return to calm between them

#### Scenario: Clear water
- **WHEN** no threat has been near the diver for several seconds
- **THEN** the music crossfades back to the calm track for the diver's depth

#### Scenario: Teppo arrives
- **WHEN** the encounter begins
- **THEN** the music crossfades to boss techno and stays there until Teppo retreats or the run ends

#### Scenario: Diving deeper
- **WHEN** the diver swims from the Shallows into the Kelp Forest and on into the Abyss with no threat near
- **THEN** the calm music crossfades to the gloomier Kelp Forest track and then to the dark Abyss track

#### Scenario: Hovering at a border
- **WHEN** the diver bobs up and down just around the border between two zones
- **THEN** the calm music keeps one track and does not switch back and forth

### Requirement: Sound effects
Collecting, attacking, hitting, taking damage, squid ink spits and hits, crafting, low oxygen, Teppo's arrival, Teppo's retreat, each win ending and defeat SHALL each have a distinct synthesised sound.

#### Scenario: Collect sound
- **WHEN** the diver collects a resource
- **THEN** a short pickup sound plays unless muted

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

### Requirement: Recognisable turtles
Turtles SHALL be drawn as clearly recognisable sea turtles in side view: a domed shell with plate markings and a lighter rim, a pale underside, a head on a short neck with a beak and an eye, a large paddle-shaped front flipper, a smaller rear flipper and a stub tail. The art SHALL NOT change collisions or behaviour.

#### Scenario: Turtle in the Shallows
- **WHEN** a turtle swims past in the Shallows
- **THEN** it reads at a glance as a sea turtle, with a shell, head and flippers

### Requirement: Turtle animation
While moving, a turtle's front flipper SHALL sweep in a slow swimming stroke; when idle the turtle SHALL drift with its flippers barely moving. Turtles SHALL be mirrored by travel direction and tilt slightly with vertical movement.

#### Scenario: Paddling
- **WHEN** a turtle patrols its patch
- **THEN** its front flipper strokes and it tilts as it rises or sinks

### Requirement: Hostile turtle look
A hostile turtle SHALL look different from a calm one: beak open and an angrier tint.

#### Scenario: Disturbed turtle
- **WHEN** the diver disturbs a turtle and it turns hostile
- **THEN** its beak is open and its colours change, so the snap is readable before the bite

### Requirement: Anglerfish tell
During an anglerfish's windup its mouth SHALL open and its lure SHALL flare brighter and larger, and a short, soft sound SHALL play, so that the coming lunge can be seen and heard. The mouth SHALL stay open through the lunge.

#### Scenario: Windup in the dark
- **WHEN** an anglerfish in the Abyss starts its windup
- **THEN** its lure visibly flares, its mouth opens and a soft cue sounds before it dashes
