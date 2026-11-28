export type Mood = 'calm' | 'danger' | 'boss';
/** Which calm track plays: the lair shares the Abyss. */
export type MusicDepth = 'shallows' | 'kelp' | 'abyss';
export type Outcome = 'playing' | 'dead' | 'dragged' | 'pearl' | 'friend';
export type Resource = 'shell' | 'stone' | 'kelp' | 'scrap' | 'pearl';
export type Upgrade = 'harpoon' | 'armour' | 'tank' | 'lamp' | 'ward';
export type RecipeId = Upgrade | 'salve' | 'bolts';
export type ZoneName = 'shallows' | 'kelp' | 'abyss' | 'lair';
export type EnemyKind = 'jellyfish' | 'turtle' | 'shark' | 'anglerfish' | 'squid';
export type Facing = -1 | 1;

export interface Vec {
  x: number;
  y: number;
}

export interface Input {
  moveX: -1 | 0 | 1;
  moveY: -1 | 0 | 1;
  /** Held: attacks repeat on cooldown. */
  attack: boolean;
  /** Edge-triggered: true for one step per key press. */
  useSalve: boolean;
  /** Held: frees the murloc at the cage. */
  interact: boolean;
}

export interface Zone {
  name: ZoneName;
  top: number;
  bottom: number;
}

export interface AirPocket {
  pos: Vec;
  radius: number;
}

export interface Plant {
  /** Bottom centre, resting on terrain. */
  pos: Vec;
  zone: ZoneName;
  height: number;
}

export interface NodeSpawn {
  kind: Resource;
  pos: Vec;
}

export interface EnemySpawn {
  kind: EnemyKind;
  pos: Vec;
}

export interface World {
  /** Size in tiles. */
  width: number;
  height: number;
  /** Row-major, 1 = solid. */
  tiles: Uint8Array;
  zones: Zone[];
  start: Vec;
  airPockets: AirPocket[];
  plants: Plant[];
  nodeSpawns: NodeSpawn[];
  enemySpawns: EnemySpawn[];
  /** Objective positions on the lair floor. */
  lair: { pearl: Vec; cage: Vec };
}

export interface Player {
  pos: Vec;
  vel: Vec;
  facing: Facing;
  /** Unit vector of the last non-zero movement input; the harpoon flies along it. */
  aim: Vec;
  hp: number;
  oxygen: number;
  oxygenMax: number;
  lowOxygen: boolean;
  inventory: Record<Resource, number>;
  upgrades: Record<Upgrade, boolean>;
  salves: number;
  wardCharges: number;
  /** Harpoon bolts left. */
  ammo: number;
  /** Seconds of invulnerability left. */
  invulnerable: number;
  attackCooldown: number;
  /** Seconds of ink blindness left. */
  inked: number;
  maxDepth: number;
}

export interface ResourceNode {
  kind: Resource;
  pos: Vec;
}

export interface Enemy {
  kind: EnemyKind;
  pos: Vec;
  /** Patrol centre. */
  home: Vec;
  /** Where it spawned; never mutated. */
  spawn: Vec;
  facing: Facing;
  hp: number;
  /** Turtle disturbed, shark chasing, anglerfish lunging, squid engaging. */
  hostile: boolean;
  /** Anglerfish lunge direction. */
  vel: Vec;
  /**
   * Anglerfish: lunge time left while hostile, rest time left otherwise.
   * Turtle: chase time left while hostile, calm-down left otherwise.
   * Shark: seconds left without line of sight while hostile; seconds stalled while returning home.
   * Squid: seconds until the next ink spit.
   */
  timer: number;
  /** Shark: chase time left while hostile, calm-down left otherwise. */
  chase: number;
  /** Seconds left of swimming directly away from the diver (shark after a bite, squid jetting). */
  flee: number;
  /** Seconds left of not acting after being hit. */
  stun: number;
  /** Anglerfish: seconds of windup left before the lunge; 0 when not winding up. */
  windup: number;
  /** Called by Teppo; removed when he retreats. */
  summoned?: boolean;
}

export interface Projectile {
  from: 'player' | 'teppo';
  pos: Vec;
  vel: Vec;
  damage: number;
  life: number;
  /** Teppo's shots only; undefined is a bolt. */
  kind?: 'bolt' | 'spear';
}

export interface InkCloud {
  pos: Vec;
  vel: Vec;
  /** Current radius, grown from `radiusStart` to `radiusEnd` over `INK.growTime`. */
  radius: number;
  radiusStart: number;
  radiusEnd: number;
  age: number;
  life: number;
  /** Whether it has already inked the diver. */
  hit: boolean;
}

export type TeppoState = 'waiting' | 'rising' | 'fighting' | 'stunned' | 'gone';

export interface TeppoAction {
  kind: 'spear' | 'lunge';
  phase: 'windup' | 'active';
  /** Seconds left in the phase. */
  timer: number;
  /** Unit vector toward the diver; tracks the diver during the windup, fixed once it ends. */
  aim: Vec;
}

export interface Teppo {
  state: TeppoState;
  pos: Vec;
  /** Current movement in px/s, for animation. */
  vel: Vec;
  action: TeppoAction | null;
  hp: number;
  phase: 1 | 2;
  /** The rope from a spear hit; null when not tethered. */
  tether: {
    /** Damage Teppo has taken since it attached. */
    damage: number;
    hacks: number;
    phase: 'tow' | 'reel';
    /** Seconds of towing left. */
    timer: number;
    /** Where Teppo tows the diver. */
    waypoint: Vec;
  } | null;
  warned: boolean;
  boltTimer: number;
  lungeTimer: number;
  spearTimer: number;
  stunTimer: number;
}

export type SimEvent =
  | { type: 'collect'; pos: Vec; resource: Resource }
  | { type: 'attack'; pos: Vec; weapon: 'knife' | 'harpoon' }
  | { type: 'hit'; pos: Vec }
  | { type: 'hurt'; pos: Vec }
  | { type: 'kill'; pos: Vec; enemy: EnemyKind }
  | { type: 'craft'; recipe: RecipeId }
  | { type: 'inkSpit'; pos: Vec }
  | { type: 'anglerWindup'; pos: Vec }
  | { type: 'inked'; pos: Vec }
  | { type: 'lowOxygen' }
  | { type: 'teppoWarning' }
  | { type: 'teppoArrives'; pos: Vec }
  | { type: 'teppoRetreats'; pos: Vec }
  | { type: 'lungeWindup'; pos: Vec }
  | { type: 'lunge'; pos: Vec }
  | { type: 'spearWindup'; pos: Vec }
  | { type: 'spearThrow'; pos: Vec }
  | { type: 'spearHit'; pos: Vec }
  | { type: 'ropeHack'; pos: Vec }
  | { type: 'ropeSnap'; pos: Vec }
  | { type: 'tetherBreak'; pos: Vec }
  | { type: 'phase2'; pos: Vec }
  | { type: 'claim'; pos: Vec; ending: 'pearl' | 'friend' }
  | { type: 'defeat'; pos: Vec };

export interface GameState {
  seed: number;
  /** Seconds of simulated play. */
  time: number;
  world: World;
  player: Player;
  nodes: ResourceNode[];
  enemies: Enemy[];
  projectiles: Projectile[];
  inkClouds: InkCloud[];
  teppo: Teppo;
  /** Claimable only once Teppo is gone. */
  lair: { pearl: { pos: Vec; taken: boolean }; cage: { pos: Vec; progress: number } };
  mood: Mood;
  /** Seconds the danger mood still lingers. */
  dangerTimer: number;
  /** Follows the diver's zone, changing only once they are well past a border. */
  musicDepth: MusicDepth;
  outcome: Outcome;
  /** Set by the test loadout; such runs are not recorded. */
  cheated: boolean;
  stats: { treasure: number; kills: number; deeds: number };
  /** Cleared at the start of each step, filled during it. */
  events: SimEvent[];
}

export interface ScoreBreakdown {
  treasure: number;
  kills: number;
  deeds: number;
  depth: number;
  boss: number;
  health: number;
  speed: number;
  ending: number;
  total: number;
}
