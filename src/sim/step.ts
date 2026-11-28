import {
  ENEMIES,
  HARPOON,
  INK,
  KNIFE,
  LAIR,
  PLAYER,
  SALVE_HEAL,
  TEPPO,
  TIMING,
  TREASURE,
  WORLD,
} from './config';
import { damageEnemy, onBite, spawnEnemy, threatens, updateEnemies } from './enemies';
import { die, hurtPlayer } from './hurt';
import {
  attachRope,
  bossMood,
  createTeppo,
  damageTeppo,
  encounterBegun,
  hackRope,
  updateTeppo,
} from './teppo';
import type { GameState, Input, MusicDepth, Vec } from './types';
import { generateWorld, isSolid, moveBody, zoneAt } from './world';

export function createGame(seed: number): GameState {
  const world = generateWorld(seed);
  return {
    seed,
    time: 0,
    world,
    player: {
      pos: { ...world.start },
      vel: { x: 0, y: 0 },
      facing: 1,
      aim: { x: 1, y: 0 },
      hp: PLAYER.hp,
      oxygen: PLAYER.oxygen,
      oxygenMax: PLAYER.oxygen,
      lowOxygen: false,
      inventory: { shell: 0, stone: 0, kelp: 0, scrap: 0, pearl: 0 },
      upgrades: { harpoon: false, armour: false, tank: false, lamp: false, ward: false },
      salves: PLAYER.startSalves,
      wardCharges: 0,
      ammo: 0,
      invulnerable: 0,
      attackCooldown: 0,
      inked: 0,
      maxDepth: world.start.y,
    },
    nodes: world.nodeSpawns.map((n) => ({ kind: n.kind, pos: { ...n.pos } })),
    enemies: world.enemySpawns.map((e) => spawnEnemy(e.kind, e.pos)),
    projectiles: [],
    inkClouds: [],
    teppo: createTeppo(world),
    lair: {
      pearl: { pos: { ...world.lair.pearl }, taken: false },
      cage: { pos: { ...world.lair.cage }, progress: 0 },
    },
    mood: 'calm',
    dangerTimer: 0,
    musicDepth: 'shallows',
    outcome: 'playing',
    cheated: false,
    stats: { treasure: 0, kills: 0, deeds: 0 },
    events: [],
  };
}

function near(a: Vec, b: Vec, distance: number): boolean {
  return Math.hypot(a.x - b.x, a.y - b.y) <= distance;
}

function movePlayer(state: GameState, dt: number, input: Input): void {
  const p = state.player;
  const speed = PLAYER.speed * (state.teppo.tether ? TEPPO.rope.swimFactor : 1);
  const length = Math.hypot(input.moveX, input.moveY) || 1;
  p.vel.x = (input.moveX / length) * speed;
  p.vel.y = (input.moveY / length) * speed;
  if (input.moveX !== 0 || input.moveY !== 0)
    p.aim = { x: input.moveX / length, y: input.moveY / length };
  const room = p.upgrades.lamp ? Infinity : Math.max(0, WORLD.gateDepth - p.pos.y);
  moveBody(state.world, p.pos, PLAYER.radius, p.vel.x * dt, Math.min(p.vel.y * dt, room));
  if (input.moveX !== 0) p.facing = input.moveX;
  p.maxDepth = Math.max(p.maxDepth, p.pos.y);
  p.invulnerable = Math.max(0, p.invulnerable - dt);
  p.attackCooldown = Math.max(0, p.attackCooldown - dt);
  p.inked = Math.max(0, p.inked - dt);
}

function breathe(state: GameState, dt: number): void {
  const p = state.player;
  if (state.world.airPockets.some((a) => near(a.pos, p.pos, a.radius)))
    p.oxygen = Math.min(p.oxygenMax, p.oxygen + PLAYER.oxygenRefill * dt);
  else p.oxygen = Math.max(0, p.oxygen - PLAYER.oxygenDrain * dt);

  const low = p.oxygen < p.oxygenMax * PLAYER.lowOxygenFraction;
  if (low && !p.lowOxygen) state.events.push({ type: 'lowOxygen' });
  p.lowOxygen = low;

  if (p.oxygen === 0) {
    p.hp -= PLAYER.suffocation * dt;
    if (p.hp <= 0) die(state);
  }
}

function collect(state: GameState): void {
  const p = state.player;
  state.nodes = state.nodes.filter((node) => {
    if (!near(node.pos, p.pos, PLAYER.collectRadius)) return true;
    p.inventory[node.kind]++;
    state.stats.treasure += TREASURE[node.kind];
    state.events.push({ type: 'collect', pos: node.pos, resource: node.kind });
    return false;
  });
}

function act(state: GameState, _dt: number, input: Input): void {
  const p = state.player;
  if (input.useSalve && p.salves > 0 && p.hp < PLAYER.hp) {
    p.salves--;
    p.hp = Math.min(PLAYER.hp, p.hp + SALVE_HEAL);
  }
  if (!input.attack || p.attackCooldown > 0) return;

  if (p.upgrades.harpoon && p.ammo > 0 && !state.teppo.tether) {
    p.ammo--;
    p.attackCooldown = HARPOON.cooldown;
    state.projectiles.push({
      from: 'player',
      pos: { ...p.pos },
      vel: { x: p.aim.x * HARPOON.speed, y: p.aim.y * HARPOON.speed },
      damage: HARPOON.damage,
      life: HARPOON.life,
    });
    state.events.push({ type: 'attack', pos: { ...p.pos }, weapon: 'harpoon' });
    return;
  }

  p.attackCooldown = KNIFE.cooldown;
  state.events.push({ type: 'attack', pos: { ...p.pos }, weapon: 'knife' });
  // The arc is the half-disc in front of the diver.
  const inArc = (pos: Vec, radius: number) =>
    near(pos, p.pos, KNIFE.reach + radius) && (pos.x - p.pos.x) * p.facing > -radius;
  for (const enemy of [...state.enemies])
    if (inArc(enemy.pos, ENEMIES[enemy.kind].radius))
      damageEnemy(state, enemy, KNIFE.damage, p.facing);
  if (inArc(state.teppo.pos, TEPPO.radius)) damageTeppo(state, KNIFE.damage);
  hackRope(state);
}

function updateProjectiles(state: GameState, dt: number): void {
  const p = state.player;
  state.projectiles = state.projectiles.filter((shot) => {
    shot.pos.x += shot.vel.x * dt;
    shot.pos.y += shot.vel.y * dt;
    shot.life -= dt;
    if (shot.life <= 0) return false;

    // Teppo's bolts pass through terrain, as he does; the spear does not.
    if (shot.from === 'teppo') {
      const spear = shot.kind === 'spear';
      if (spear && isSolid(state.world, shot.pos.x, shot.pos.y)) return false;
      const radius = spear ? TEPPO.spear.radius : TEPPO.bolt.radius;
      if (!near(shot.pos, p.pos, PLAYER.radius + radius)) return true;
      hurtPlayer(state, shot.damage);
      if (spear && state.outcome === 'playing') attachRope(state);
      return false;
    }

    if (isSolid(state.world, shot.pos.x, shot.pos.y)) return false;
    const enemy = state.enemies.find((e) =>
      near(e.pos, shot.pos, ENEMIES[e.kind].radius + HARPOON.radius),
    );
    if (enemy) {
      damageEnemy(state, enemy, shot.damage, shot.vel.x);
      return false;
    }
    if (
      encounterBegun(state.teppo) &&
      near(state.teppo.pos, shot.pos, TEPPO.radius + HARPOON.radius)
    ) {
      damageTeppo(state, shot.damage);
      return false;
    }
    return true;
  });
}

function updateInkClouds(state: GameState, dt: number): void {
  const p = state.player;
  state.inkClouds = state.inkClouds.filter((cloud) => {
    cloud.age += dt;
    if (cloud.age >= cloud.life) return false;
    cloud.radius =
      cloud.radiusStart +
      (cloud.radiusEnd - cloud.radiusStart) * Math.min(1, cloud.age / INK.growTime);

    const speed = Math.hypot(cloud.vel.x, cloud.vel.y);
    if (speed > 0) {
      const slowed = Math.max(0, speed - INK.drag * dt) / speed;
      cloud.vel.x *= slowed;
      cloud.vel.y *= slowed;
      const before = { ...cloud.pos };
      const dx = cloud.vel.x * dt;
      const dy = cloud.vel.y * dt;
      moveBody(state.world, cloud.pos, 0, dx, dy);
      if (cloud.pos.x !== before.x + dx || cloud.pos.y !== before.y + dy)
        cloud.vel = { x: 0, y: 0 };
    }

    if (!cloud.hit && near(cloud.pos, p.pos, cloud.radius + PLAYER.radius)) {
      cloud.hit = true;
      p.inked = INK.duration;
      state.events.push({ type: 'inked', pos: { ...p.pos } });
      hurtPlayer(state, INK.damage);
    }
    return true;
  });
}

function bite(state: GameState): void {
  for (const enemy of state.enemies) {
    const c = ENEMIES[enemy.kind];
    if (
      c.damage > 0 &&
      enemy.stun <= 0 &&
      near(enemy.pos, state.player.pos, c.radius + PLAYER.radius) &&
      hurtPlayer(state, c.damage)
    )
      onBite(enemy);
  }
}

function claim(state: GameState, dt: number, input: Input): void {
  const { pearl, cage } = state.lair;
  const p = state.player;
  if (state.teppo.state !== 'gone') return;

  if (near(pearl.pos, p.pos, LAIR.pearlRadius)) {
    pearl.taken = true;
    state.outcome = 'pearl';
    state.events.push({ type: 'claim', pos: { ...pearl.pos }, ending: 'pearl' });
    return;
  }

  cage.progress =
    input.interact && near(cage.pos, p.pos, LAIR.claimReach)
      ? Math.min(1, cage.progress + dt / LAIR.holdTime)
      : 0;
  if (cage.progress >= 1) {
    state.outcome = 'friend';
    state.events.push({ type: 'claim', pos: { ...cage.pos }, ending: 'friend' });
  }
}

function updateMood(state: GameState, dt: number): void {
  const chased = state.enemies.some((e) => threatens(state, e));
  state.dangerTimer = chased ? TIMING.dangerLinger : Math.max(0, state.dangerTimer - dt);
  if (bossMood(state.teppo)) state.mood = 'boss';
  else state.mood = state.dangerTimer > 0 ? 'danger' : 'calm';
  state.musicDepth = musicDepth(state);
}

function depthAt(state: GameState, y: number): MusicDepth {
  const zone = zoneAt(state.world, y);
  return zone === 'lair' ? 'abyss' : zone;
}

/** Changes only when the diver is at least the margin past a border, so both sides agree. */
function musicDepth(state: GameState): MusicDepth {
  const { y } = state.player.pos;
  const margin = TIMING.depthMusicMargin;
  const above = depthAt(state, y - margin);
  return above === depthAt(state, y + margin) ? above : state.musicDepth;
}

const STAGES: ((state: GameState, dt: number, input: Input) => void)[] = [
  movePlayer,
  breathe,
  collect,
  act,
  updateProjectiles,
  updateEnemies,
  updateInkClouds,
  bite,
  updateTeppo,
  claim,
  updateMood,
];

export function step(state: GameState, input: Input, dt: number): void {
  state.events = [];
  if (state.outcome !== 'playing') return;
  state.time += dt;
  for (const stage of STAGES) {
    stage(state, dt, input);
    if (state.outcome !== 'playing') return;
  }
}
