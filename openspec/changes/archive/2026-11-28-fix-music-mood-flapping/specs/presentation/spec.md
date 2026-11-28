## MODIFIED Requirements

### Requirement: Adaptive music
Music SHALL be synthesised at runtime in three moods: calm (slow, ambient) when nothing threatens; danger (faster, percussive, tense) while a shark, squid or anglerfish threatens the diver; boss (energetic techno) from the moment Teppo comes for the diver until he retreats. Moods SHALL crossfade without a hard cut. Danger SHALL linger until no threat has been present for several seconds, so that passing a string of threats gives one continuous danger passage rather than switching back and forth. Danger that returns shortly after fading SHALL continue where it left off rather than restart from its quiet opening. Audio SHALL start only after the first key press, and M SHALL mute and unmute everything.

#### Scenario: Shark gives chase
- **WHEN** a shark starts chasing the diver
- **THEN** the music crossfades from calm to danger within two seconds

#### Scenario: Swimming past anglerfish
- **WHEN** the diver swims through the Abyss past several anglerfish a few seconds apart
- **THEN** the music stays danger throughout and does not return to calm between them

#### Scenario: Clear water
- **WHEN** no threat has been near the diver for several seconds
- **THEN** the music crossfades back to calm

#### Scenario: Teppo arrives
- **WHEN** the encounter begins
- **THEN** the music crossfades to boss techno and stays there until Teppo retreats or the run ends
