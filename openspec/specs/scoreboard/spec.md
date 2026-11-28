# scoreboard Specification

## Purpose
How runs are scored and how the local top ten is kept.

## Requirements

### Requirement: Scoring
Score SHALL be the sum of treasure value collected, kill rewards, a depth bonus for the deepest point reached, small deed rewards (crafting and escaping Teppo's rope), the boss bonus once Teppo has retreated, and, on a win only, bonuses for remaining health and for finishing faster plus an ending bonus: a large one for the pearl ending and a smaller one for the friend ending. The score screen SHALL show the breakdown.

#### Scenario: Crafting scores a little
- **WHEN** the diver crafts an upgrade or a consumable
- **THEN** the score rises by a small amount (50 for an upgrade, 10 for a consumable such as a salve or bolts), counted in the deeds row of the breakdown

#### Scenario: Escaping the rope scores a little
- **WHEN** the diver cuts Teppo's rope by hacking it or by damaging him enough
- **THEN** the score rises by 50 in the deeds row

#### Scenario: A win scores higher than a loss
- **WHEN** two runs collect and kill identically but only one ends in a win
- **THEN** the winning run has the higher score

#### Scenario: Rich or friend
- **WHEN** two otherwise identical runs end, one with the pearl and one with Brlrlrggh'h
- **THEN** the pearl run has the higher score and each run's ending is named on the score screen and the board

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
