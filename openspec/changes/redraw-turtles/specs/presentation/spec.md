## ADDED Requirements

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
