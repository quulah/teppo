## ADDED Requirements

### Requirement: Scoring
Score SHALL be the sum of treasure value collected, kill rewards, a depth bonus for the deepest point reached and, on victory only, the boss bonus plus bonuses for remaining health and for finishing faster. The score screen SHALL show the breakdown.

#### Scenario: Victory scores higher than death
- **WHEN** two runs collect and kill identically but only one defeats Teppo
- **THEN** the victorious run has the higher score

### Requirement: Local top ten
After each run that qualifies for the top ten the player SHALL enter a name of 1 to 10 characters, prefilled with the last name used. The ten best runs SHALL persist in the browser across reloads, each with name, score, outcome and date, sorted by score descending. The board SHALL be shown on the title and score screens with the run just finished highlighted.

#### Scenario: New high score
- **WHEN** a run ends with a score that ranks in the top ten
- **THEN** the player is asked for a name and the entry appears on the board at its rank

#### Scenario: Score too low
- **WHEN** a run ends with a score below the tenth entry of a full board
- **THEN** no name is asked and the board is unchanged

### Requirement: Robust storage
Missing, corrupt or unavailable stored score data SHALL be treated as an empty board and SHALL never prevent the game from starting or a run from ending.

#### Scenario: Corrupt data
- **WHEN** the stored board is not valid score data
- **THEN** the game shows an empty board and overwrites it on the next save

#### Scenario: Storage blocked
- **WHEN** the browser refuses storage access
- **THEN** the game stays playable and the board lasts for the page session only
