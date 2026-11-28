# crafting Specification

## Purpose
What the diver can craft, how the crafting menu works, and what each item and its ammunition do.

## Requirements

### Requirement: Pausing crafting menu
Pressing E during a dive SHALL open a crafting menu that pauses the simulation. The menu SHALL list every recipe with its cost, effect, and whether it is affordable or already owned. Up/Down SHALL select, Enter or Space SHALL craft, E or Escape SHALL close.

#### Scenario: Time stops while crafting
- **WHEN** the crafting menu is open
- **THEN** oxygen, enemies and the run timer do not advance

#### Scenario: Cannot afford
- **WHEN** the player tries to craft a recipe without the required resources
- **THEN** nothing is consumed and the recipe stays unowned

### Requirement: Starting kit
A new run SHALL start with one kelp salve.

#### Scenario: Fresh run
- **WHEN** a run starts
- **THEN** the diver holds one salve and no upgrades

### Requirement: Item descriptions
Item descriptions SHALL say what the player does with the item, and SHALL NOT name or describe Teppo or his attacks. The harpoon gun's description SHALL say that the attack key fires it. When an upgrade is crafted a short notice SHALL tell the player how to use it.

#### Scenario: Harpoon crafted
- **WHEN** the player crafts the harpoon gun
- **THEN** a notice says it is ready and which key fires it

### Requirement: Harpoon ammunition
The harpoon gun SHALL consume one bolt per shot. When the diver has no bolts the attack key SHALL use the knife. Bolts SHALL be crafted from the crafting menu once the harpoon gun is owned, and the HUD SHALL show the bolt count.

#### Scenario: Running dry
- **WHEN** the diver fires the last bolt
- **THEN** the next attack uses the knife and the HUD shows that the gun is empty

#### Scenario: Crafting bolts
- **WHEN** the diver owns the harpoon gun and crafts bolts with 1 stone and 1 kelp
- **THEN** the bolts increase by 5, up to a maximum of 30

#### Scenario: No gun yet
- **WHEN** the diver does not own the harpoon gun
- **THEN** the bolts recipe cannot be crafted

### Requirement: Recipes
The game SHALL offer these recipes. Upgrades are one-time; the salve is repeatable.

| Item | Cost | Effect |
|------|------|--------|
| Harpoon gun | 2 stone, 1 kelp | Attack becomes a ranged projectile; comes with 6 bolts |
| Harpoon bolts | 1 stone, 1 kelp | Repeatable; adds 5 bolts of ammunition, up to 30 |
| Shell armour | 4 shell, 1 kelp | Damage taken reduced |
| Air tank | 3 scrap, 2 shell | Oxygen capacity increased and refilled |
| Dive lamp | 2 scrap, 1 pearl | Larger light radius; required to pass the deep gate |
| Tide ward | 3 pearl, 2 stone | Wards off the deep, three uses |
| Kelp salve | 2 kelp | Consumable; restores health when used with Q |

#### Scenario: Craft the harpoon gun
- **WHEN** the player crafts the harpoon gun with at least 2 stone and 1 kelp
- **THEN** the resources are consumed and the next attack fires a harpoon projectile

#### Scenario: One-time upgrade
- **WHEN** an upgrade is already owned
- **THEN** it cannot be crafted again

#### Scenario: Use a salve
- **WHEN** the player presses Q with at least one salve and less than full health
- **THEN** one salve is consumed and health is restored up to the maximum
