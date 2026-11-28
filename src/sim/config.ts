import type { EnemyKind, RecipeId, Resource, Zone, ZoneName } from './types';

export const TILE = 16;

export const WORLD = {
  widthTiles: 30,
  heightTiles: 580,
  startDepth: 24,
  /** Without the dive lamp the diver cannot swim below this depth. */
  gateDepth: 8400,
  wallMin: 1,
  wallMax: 9,
  /** Chance per row that a wall changes thickness by one tile. */
  wallWander: 0.5,
  channelWidth: 4,
  /** Largest sideways move of the channel centre per row, in tiles. */
  channelWander: 0.8,
  channelMargin: 5,
  ledgeChance: 0.15,
  ledgeLengthMin: 3,
  ledgeLengthMax: 11,
  airPocketSpacing: 800,
  airPocketRadius: 14,
  /** No creature spawns above this depth. */
  safeDepth: 140,
  plantHeightMin: 10,
  plantHeightMax: 44,
  /** Scales every `ZONE_TABLES` enemy count. */
  enemyDensity: 0.6,
};

export const ZONES: Zone[] = [
  { name: 'shallows', top: 0, bottom: 2000 },
  { name: 'kelp', top: 2000, bottom: 4600 },
  { name: 'abyss', top: 4600, bottom: 8800 },
  { name: 'lair', top: 8800, bottom: 9280 },
];

export const ZONE_TABLES: Record<
  ZoneName,
  {
    nodes: Partial<Record<Resource, number>>;
    enemies: Partial<Record<EnemyKind, number>>;
    plants: number;
  }
> = {
  shallows: {
    nodes: { shell: 23, stone: 17, kelp: 11 },
    enemies: { jellyfish: 11, turtle: 6 },
    plants: 40,
  },
  kelp: {
    nodes: { shell: 16, stone: 16, kelp: 26, scrap: 16, pearl: 3 },
    enemies: { jellyfish: 13, turtle: 7, shark: 10, squid: 10 },
    plants: 72,
  },
  abyss: {
    nodes: { shell: 12, stone: 24, kelp: 12, scrap: 30, pearl: 24 },
    enemies: { jellyfish: 18, shark: 12, anglerfish: 24, squid: 11 },
    plants: 36,
  },
  lair: { nodes: { pearl: 2 }, enemies: {}, plants: 0 },
};

export const PLAYER = {
  radius: 5,
  hp: 100,
  speed: 70,
  oxygen: 100,
  oxygenDrain: 1.6,
  oxygenRefill: 80,
  lowOxygenFraction: 0.25,
  suffocation: 8,
  invulnerable: 0.8,
  collectRadius: 10,
  lightRadius: 48,
  lampLightRadius: 80,
  startSalves: 1,
};

export const KNIFE = { damage: 14, reach: 18, cooldown: 0.35 };
export const HARPOON = { damage: 18, speed: 220, cooldown: 0.55, life: 1.2, radius: 3 };
export const HIT = { knockback: 12, stun: 0.25 };

export const ARMOUR_FACTOR = 0.6;
export const TANK_BONUS = 60;
export const WARD_CHARGES = 3;
export const SALVE_HEAL = 35;
export const AMMO = { gunStart: 6, bolts: 5, cap: 30 };

export const RECIPE_COSTS: Record<RecipeId, Partial<Record<Resource, number>>> = {
  harpoon: { stone: 2, kelp: 1 },
  armour: { shell: 4, kelp: 1 },
  tank: { scrap: 3, shell: 2 },
  lamp: { scrap: 2, pearl: 1 },
  ward: { pearl: 3, stone: 2 },
  salve: { kelp: 2 },
  bolts: { stone: 1, kelp: 1 },
};

export const TREASURE: Record<Resource, number> = {
  shell: 20,
  stone: 10,
  kelp: 10,
  scrap: 40,
  pearl: 150,
};

/** Radii stay under half a tile, so a body spawned at a tile centre never overlaps terrain. */
export const ENEMIES = {
  jellyfish: { hp: 10, damage: 8, points: 100, radius: 5, bobSpeed: 1.5, bobRange: 12 },
  turtle: {
    hp: 40,
    damage: 6,
    points: 150,
    radius: 7,
    disturbRadius: 28,
    patrolSpeed: 15,
    patrolRange: 32,
    speed: 30,
    /** Seconds of chasing before it gives up. */
    giveUp: 2,
    /** Chase ends beyond this distance from home. */
    leash: 48,
    /** Seconds after giving up during which proximity does not disturb it. */
    calmDown: 4,
  },
  shark: {
    hp: 36,
    damage: 12,
    points: 300,
    radius: 7,
    sight: 90,
    patrolSpeed: 35,
    patrolRange: 56,
    speed: 64,
    /** Seconds without line of sight before it gives up. */
    giveUp: 3,
    /** Chase ends beyond this distance from the diver. */
    leash: 160,
    /** Seconds of chasing before it gives up regardless of sight. */
    maxChase: 8,
    /** Seconds after giving up during which it ignores the diver. */
    calmDown: 4,
    /** Every bite extends the chase to at least this many seconds. */
    chewTime: 3,
    /** Radius around its spawn point that it never leaves while chasing. */
    territory: 170,
    /** Seconds of not closing in on home while returning before it re-homes where it is. */
    stallTime: 1.5,
    /** Closing speed toward home, in px/s, below which a returning shark counts as stalled. */
    stallSpeed: 3,
  },
  /** `damage` is 0: only its ink hurts. */
  squid: {
    hp: 24,
    damage: 0,
    points: 250,
    radius: 6,
    sight: 150,
    /** Preferred distance band from the diver. */
    minRange: 70,
    maxRange: 110,
    speed: 45,
    strafeSpeed: 15,
    patrolSpeed: 15,
    patrolRange: 40,
    spitInterval: 2.4,
    jetSpeed: 140,
    jetTime: 0.6,
    /** Diver closer than this triggers a jet. */
    jetTrigger: 36,
  },
  anglerfish: {
    hp: 30,
    damage: 16,
    points: 350,
    radius: 6,
    trigger: 64,
    lungeSpeed: 150,
    lungeTime: 0.5,
    rest: 1.4,
    /** Pause before the lunge; the aim is locked when it begins, so a diver who reacts can dodge. */
    windup: 0.35,
    /** Drift backwards during the windup, px/s. */
    windupRecoil: 12,
  },
};

export const INK = {
  damage: 5,
  duration: 4.5,
  speed: 95,
  /** Speed lost per second; the cloud has slowed to about 20 px/s by the end of its life. */
  drag: 25,
  radiusStart: 4,
  radiusEnd: 20,
  /** Seconds over which the radius grows; it holds afterwards. */
  growTime: 1.2,
  life: 3,
  /** The stationary cloud a squid leaves when it jets away. */
  jetCloud: { radiusStart: 6, radiusEnd: 16, life: 3 },
};

export const TEPPO = {
  hp: 320,
  radius: 18,
  /** Health never drops below this: at it he retreats for good. */
  retreatHp: 10,
  riseSpeed: 450,
  arriveDistance: 80,
  /** Waiting: a slow ellipse in the upper lair, `centreDepth` px below the lair's top. */
  prowl: { centreDepth: 150, radiusX: 140, radiusY: 55, speed: 25 },
  /** Fighting: orbit the diver, the radius swinging between the two bounds every `radiusPeriod` s. */
  stalk: { radiusMin: 90, radiusMax: 140, radiusPeriod: 6, speed: 40, radialGain: 2 },
  lunge: { interval: [7, 5], windup: 0.6, time: 0.5, speed: 170, damage: 18 },
  bolt: {
    count: 3,
    spread: 0.3,
    damage: 10,
    speed: 110,
    life: 3.5,
    radius: 3,
    /** Seconds between volleys, by phase. */
    interval: [2.2, 1.5],
  },
  spear: {
    interval: [8, 6],
    windup: 0.7,
    /** Seconds Teppo holds still after the throw. */
    recover: 0.25,
    speed: 240,
    life: 2.5,
    radius: 7,
    damage: 8,
    /** Fraction of the diver's predicted displacement the throw leads by. */
    lead: 1,
  },
  rope: {
    /** The tow only pulls the diver while farther than this from Teppo. */
    length: 120,
    waypointDistance: 200,
    towSpeed: 50,
    towTime: 4,
    reelSpeed: 60,
    /** Diver's own swim speed is scaled by this while roped, so the pull wins. */
    swimFactor: 0.3,
    /** Knife swings that cut the rope. */
    hacks: 8,
    /** Teppo's stun after the rope is cut by hacking. */
    stun: 1.5,
    /** Damage to Teppo that cuts the rope. */
    breakDamage: 28,
  },
  /** The diver this close to Teppo is dragged under. */
  tether: { reach: 14 },
  stun: 2,
  summons: 2,
  summonDistance: 48,
};

export const TIMING = {
  teppoWarning: 225,
  teppoArrival: 240,
  dangerLinger: 7,
  /** Pixels past a zone border before the calm music follows, so bobbing on a border does not flip it. */
  depthMusicMargin: 32,
};

export const SCORE = {
  depthPerPixel: 1,
  boss: 5000,
  ending: { pearl: 10000, friend: 3000 },
  perHealth: 10,
  perSecond: 20,
  parTime: 300,
  deeds: { upgrade: 50, consumable: 10, ropeCut: 50 },
};

export const LAIR = {
  /** Distance between the pearl and the cage. */
  separation: 120,
  claimReach: 20,
  /** Seconds of held interact to free the murloc. */
  holdTime: 1.5,
  pearlRadius: 10,
};
