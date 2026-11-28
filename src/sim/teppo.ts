import { PLAYER, TEPPO, TILE, TIMING } from './config';
import { spawnEnemy } from './enemies';
import { hurtPlayer } from './hurt';
import type { GameState, Vec, World, Teppo } from './types';
import { isSolid, moveBody, zoneBounds } from './world';

/** Where the waiting Teppo is at `time`, and his velocity there. */
function prowl(world: World, time: number): { pos: Vec; vel: Vec } {
  const c = TEPPO.prowl;
  const rate = c.speed / ((c.radiusX + c.radiusY) / 2);
  const angle = time * rate;
  return {
    pos: {
      x: (world.width * TILE) / 2 + Math.cos(angle) * c.radiusX,
      y: zoneBounds(world, 'lair').top + c.centreDepth + Math.sin(angle) * c.radiusY,
    },
    vel: {
      x: -Math.sin(angle) * c.radiusX * rate,
      y: Math.cos(angle) * c.radiusY * rate,
    },
  };
}

export function createTeppo(world: World): Teppo {
  const start = prowl(world, 0);
  return {
    state: 'waiting',
    pos: start.pos,
    vel: start.vel,
    action: null,
    hp: TEPPO.hp,
    phase: 1,
    tether: null,
    warned: false,
    boltTimer: 0,
    lungeTimer: 0,
    tetherTimer: 0,
    stunTimer: 0,
  };
}

export function encounterBegun(teppo: Teppo): boolean {
  return teppo.state !== 'waiting' && teppo.state !== 'rising' && teppo.state !== 'gone';
}

function arrive(state: GameState): void {
  const t = state.teppo;
  t.state = 'fighting';
  t.boltTimer = TEPPO.bolt.interval[0];
  t.lungeTimer = TEPPO.lunge.interval[0];
  t.tetherTimer = TEPPO.tether.interval[0];
  state.events.push({ type: 'teppoArrives', pos: { ...t.pos } });
}

function unitToDiver(state: GameState): Vec {
  const dx = state.player.pos.x - state.teppo.pos.x;
  const dy = state.player.pos.y - state.teppo.pos.y;
  const dist = Math.hypot(dx, dy) || 1;
  return { x: dx / dist, y: dy / dist };
}

/** Teppo ignores terrain: he has to be able to reach the diver anywhere. */
function swim(t: Teppo, vel: Vec, dt: number): void {
  t.vel = vel;
  t.pos.x += vel.x * dt;
  t.pos.y += vel.y * dt;
}

function approach(state: GameState, speed: number, dt: number): void {
  const t = state.teppo;
  const dist = Math.hypot(state.player.pos.x - t.pos.x, state.player.pos.y - t.pos.y);
  const aim = unitToDiver(state);
  const move = Math.min(speed, dist / dt);
  swim(t, { x: aim.x * move, y: aim.y * move }, dt);
}

/** Circles the diver, the radius swinging in and out over time. */
function stalk(state: GameState, dt: number): void {
  const t = state.teppo;
  const c = TEPPO.stalk;
  const toward = unitToDiver(state);
  // Unit vector from the diver out to Teppo.
  const ux = -toward.x;
  const uy = -toward.y;
  const dist = Math.hypot(state.player.pos.x - t.pos.x, state.player.pos.y - t.pos.y);
  const swing = Math.sin((state.time * 2 * Math.PI) / c.radiusPeriod);
  const wanted = (c.radiusMin + c.radiusMax) / 2 + ((c.radiusMax - c.radiusMin) / 2) * swing;
  const radial = Math.max(-c.speed, Math.min(c.speed, (wanted - dist) * c.radialGain));
  swim(t, { x: -uy * c.speed + ux * radial, y: ux * c.speed + uy * radial }, dt);
}

function fireBolts(state: GameState): void {
  const t = state.teppo;
  const c = TEPPO.bolt;
  const aim = Math.atan2(state.player.pos.y - t.pos.y, state.player.pos.x - t.pos.x);
  for (let i = 0; i < c.count; i++) {
    const angle = aim + (i - (c.count - 1) / 2) * c.spread;
    state.projectiles.push({
      from: 'teppo',
      pos: { ...t.pos },
      vel: { x: Math.cos(angle) * c.speed, y: Math.sin(angle) * c.speed },
      damage: c.damage,
      life: c.life,
    });
  }
}

function summonSharks(state: GameState): void {
  const t = state.teppo;
  for (let i = 0; i < TEPPO.summons; i++) {
    const x = t.pos.x + (i % 2 === 0 ? 1 : -1) * TEPPO.summonDistance;
    const spot = isSolid(state.world, x, t.pos.y) ? state.player.pos : { x, y: t.pos.y };
    // Tile centres are always clear of neighbouring terrain.
    const shark = spawnEnemy('shark', {
      x: (Math.floor(spot.x / TILE) + 0.5) * TILE,
      y: (Math.floor(spot.y / TILE) + 0.5) * TILE,
    });
    shark.summoned = true;
    state.enemies.push(shark);
  }
}

function startLunge(state: GameState): void {
  const t = state.teppo;
  t.lungeTimer = TEPPO.lunge.interval[t.phase - 1];
  t.action = { kind: 'lunge', phase: 'windup', timer: TEPPO.lunge.windup, aim: unitToDiver(state) };
  state.events.push({ type: 'lungeWindup', pos: { ...t.pos } });
}

/** Advances the running action; Teppo holds still during a windup. */
function updateAction(state: GameState, dt: number): void {
  const t = state.teppo;
  const action = t.action!;
  action.timer -= dt;
  if (action.phase === 'windup') {
    t.vel = { x: 0, y: 0 };
    action.aim = unitToDiver(state);
    if (action.timer > 0) return;
    action.phase = 'active';
    action.timer = TEPPO.lunge.time;
    state.events.push({ type: 'lunge', pos: { ...t.pos } });
    return;
  }
  const c = TEPPO.lunge;
  swim(t, { x: action.aim.x * c.speed, y: action.aim.y * c.speed }, dt);
  const p = state.player;
  if (Math.hypot(p.pos.x - t.pos.x, p.pos.y - t.pos.y) <= TEPPO.radius + PLAYER.radius)
    hurtPlayer(state, c.damage);
  if (action.timer <= 0) t.action = null;
}

export function updateTeppo(state: GameState, dt: number): void {
  const t = state.teppo;
  const p = state.player;
  const dist = () => Math.hypot(p.pos.x - t.pos.x, p.pos.y - t.pos.y);

  switch (t.state) {
    case 'waiting': {
      const path = prowl(state.world, state.time);
      t.pos = path.pos;
      t.vel = path.vel;
      if (p.pos.y >= zoneBounds(state.world, 'lair').top) arrive(state);
      else if (state.time >= TIMING.teppoArrival) t.state = 'rising';
      else if (!t.warned && state.time >= TIMING.teppoWarning) {
        t.warned = true;
        state.events.push({ type: 'teppoWarning' });
      }
      break;
    }
    case 'rising':
      approach(state, TEPPO.riseSpeed, dt);
      if (dist() <= TEPPO.arriveDistance) arrive(state);
      break;
    case 'stunned':
      t.vel = { x: 0, y: 0 };
      t.stunTimer -= dt;
      if (t.stunTimer <= 0) t.state = 'fighting';
      break;
    case 'fighting': {
      if (t.action) updateAction(state, dt);
      else if (t.tether) approach(state, TEPPO.stalk.speed, dt);
      else stalk(state, dt);

      t.boltTimer -= dt;
      if (t.boltTimer <= 0 && t.action?.phase !== 'windup') {
        t.boltTimer = TEPPO.bolt.interval[t.phase - 1];
        fireBolts(state);
      }
      if (t.tether) {
        const d = dist() || 1;
        const pull = TEPPO.tether.pull * dt;
        moveBody(
          state.world,
          p.pos,
          PLAYER.radius,
          ((t.pos.x - p.pos.x) / d) * pull,
          ((t.pos.y - p.pos.y) / d) * pull,
        );
        if (dist() <= TEPPO.tether.reach) {
          state.outcome = 'dragged';
          state.events.push({ type: 'defeat', pos: { ...p.pos } });
        }
        break;
      }
      t.lungeTimer -= dt;
      if (t.lungeTimer <= 0 && !t.action) startLunge(state);
      t.tetherTimer -= dt;
      if (t.tetherTimer <= 0) {
        t.tetherTimer = TEPPO.tether.interval[t.phase - 1];
        if (p.wardCharges > 0) {
          p.wardCharges--;
          state.events.push({ type: 'tetherBreak', pos: { ...p.pos } });
        } else {
          t.tether = { damage: 0 };
          state.events.push({ type: 'tether', pos: { ...p.pos } });
        }
      }
      break;
    }
    case 'gone':
      break;
  }
}

export function damageTeppo(state: GameState, amount: number): void {
  const t = state.teppo;
  if (t.state !== 'fighting' && t.state !== 'stunned') return;
  t.hp -= amount;
  state.events.push({ type: 'hit', pos: { ...t.pos } });
  if (t.hp <= TEPPO.retreatHp) {
    t.hp = TEPPO.retreatHp;
    t.state = 'gone';
    t.tether = null;
    t.action = null;
    t.vel = { x: 0, y: 0 };
    state.projectiles = state.projectiles.filter((shot) => shot.from !== 'teppo');
    state.enemies = state.enemies.filter((enemy) => !enemy.summoned);
    state.events.push({ type: 'teppoRetreats', pos: { ...t.pos } });
    return;
  }
  if (t.tether) {
    t.tether.damage += amount;
    if (t.tether.damage >= TEPPO.tether.breakDamage) {
      t.tether = null;
      t.state = 'stunned';
      t.stunTimer = TEPPO.stun;
      state.events.push({ type: 'tetherBreak', pos: { ...t.pos } });
    }
  }
  if (t.phase === 1 && t.hp < TEPPO.hp / 2) {
    t.phase = 2;
    summonSharks(state);
    state.events.push({ type: 'phase2', pos: { ...t.pos } });
  }
}
