## MODIFIED Requirements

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
