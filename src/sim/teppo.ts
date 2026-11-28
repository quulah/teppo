import { PLAYER, SCORE, TEPPO, TILE, TIMING } from './config';
import { spawnEnemy } from './enemies';
import { hurtPlayer } from './hurt';
import type { GameState, Vec, World, Teppo } from './types';
import { createRng } from './rng';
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
    spearTimer: 0,
    stunTimer: 0,
  };
}

export function encounterBegun(teppo: Teppo): boolean {
  return teppo.state !== 'waiting' && teppo.state !== 'rising' && teppo.state !== 'gone';
}

/** Boss music from the moment Teppo comes for the diver until he retreats. */
export function bossMood(teppo: Teppo): boolean {
  return teppo.state === 'rising' || teppo.state === 'fighting' || teppo.state === 'stunned';
}

function arrive(state: GameState): void {
  const t = state.teppo;
  t.state = 'fighting';
  t.boltTimer = TEPPO.bolt.interval[0];
  t.lungeTimer = TEPPO.lunge.interval[0];
  t.spearTimer = TEPPO.spear.interval[0];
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

function swimToward(t: Teppo, target: Vec, speed: number, dt: number): void {
  const dx = target.x - t.pos.x;
  const dy = target.y - t.pos.y;
  const dist = Math.hypot(dx, dy) || 1;
  const move = Math.min(speed, dist / dt);
  swim(t, { x: (dx / dist) * move, y: (dy / dist) * move }, dt);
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

/** Unit direction to where the diver will be if they keep their velocity, led by `spear.lead`. */
function ledAim(state: GameState): Vec {
  const { pos, vel } = state.player;
  const c = TEPPO.spear;
  const flight =
    (Math.hypot(pos.x - state.teppo.pos.x, pos.y - state.teppo.pos.y) / c.speed) * c.lead;
  const dx = pos.x + vel.x * flight - state.teppo.pos.x;
  const dy = pos.y + vel.y * flight - state.teppo.pos.y;
  const dist = Math.hypot(dx, dy) || 1;
  return { x: dx / dist, y: dy / dist };
}

function startSpear(state: GameState): void {
  const t = state.teppo;
  t.spearTimer = TEPPO.spear.interval[t.phase - 1];
  t.action = { kind: 'spear', phase: 'windup', timer: TEPPO.spear.windup, aim: ledAim(state) };
  state.events.push({ type: 'spearWindup', pos: { ...t.pos } });
}

function throwSpear(state: GameState, aim: Vec): void {
  const c = TEPPO.spear;
  state.projectiles.push({
    from: 'teppo',
    kind: 'spear',
    pos: { ...state.teppo.pos },
    vel: { x: aim.x * c.speed, y: aim.y * c.speed },
    damage: c.damage,
    life: c.life,
  });
  state.events.push({ type: 'spearThrow', pos: { ...state.teppo.pos } });
}

function lungeContact(state: GameState): void {
  const t = state.teppo;
  const p = state.player;
  if (Math.hypot(p.pos.x - t.pos.x, p.pos.y - t.pos.y) <= TEPPO.radius + PLAYER.radius)
    hurtPlayer(state, TEPPO.lunge.damage);
}

/** Advances the running action; Teppo holds still except while dashing. */
function updateAction(state: GameState, dt: number): void {
  const t = state.teppo;
  const action = t.action!;
  action.timer -= dt;
  if (action.phase === 'windup') {
    t.vel = { x: 0, y: 0 };
    action.aim = action.kind === 'spear' ? ledAim(state) : unitToDiver(state);
    if (action.timer > 0) return;
    action.phase = 'active';
    if (action.kind === 'lunge') {
      action.timer = TEPPO.lunge.time;
      state.events.push({ type: 'lunge', pos: { ...t.pos } });
    } else {
      action.timer = TEPPO.spear.recover;
      throwSpear(state, action.aim);
    }
    return;
  }
  if (action.kind === 'lunge') {
    const speed = TEPPO.lunge.speed;
    swim(t, { x: action.aim.x * speed, y: action.aim.y * speed }, dt);
    lungeContact(state);
  } else t.vel = { x: 0, y: 0 };
  if (action.timer <= 0) t.action = null;
}

/** A point `waypointDistance` from Teppo, in the direction whose path from the diver is the most open. */
function chooseWaypoint(state: GameState): Vec {
  const { teppo: t, player: p, world } = state;
  const directions = 8;
  const samples = 5;
  const start = createRng(state.seed ^ Math.floor(state.time * 1000))() * directions;
  let best = t.pos;
  let bestOpen = -1;
  for (let i = 0; i < directions; i++) {
    const angle = ((Math.floor(start) + i) / directions) * 2 * Math.PI;
    const point = {
      x: t.pos.x + Math.cos(angle) * TEPPO.rope.waypointDistance,
      y: t.pos.y + Math.sin(angle) * TEPPO.rope.waypointDistance,
    };
    let open = 0;
    for (let s = 1; s <= samples; s++)
      if (
        !isSolid(
          world,
          p.pos.x + ((point.x - p.pos.x) * s) / samples,
          p.pos.y + ((point.y - p.pos.y) * s) / samples,
        )
      )
        open++;
    if (open > bestOpen) {
      best = point;
      bestOpen = open;
    }
  }
  return best;
}

/** The spear has hit the diver: a ward charge cancels the rope, otherwise it attaches. */
export function attachRope(state: GameState): void {
  const t = state.teppo;
  const p = state.player;
  t.action = null;
  if (t.tether) return;
  if (p.wardCharges > 0) {
    p.wardCharges--;
    state.events.push({ type: 'tetherBreak', pos: { ...p.pos } });
    return;
  }
  t.tether = {
    damage: 0,
    hacks: 0,
    phase: 'tow',
    timer: TEPPO.rope.towTime,
    waypoint: chooseWaypoint(state),
  };
  state.events.push({ type: 'spearHit', pos: { ...p.pos } });
}

/** One attack swing at the rope; the last cuts it and stuns Teppo. */
export function hackRope(state: GameState): void {
  const t = state.teppo;
  if (!t.tether) return;
  state.events.push({ type: 'ropeHack', pos: { ...state.player.pos } });
  if (++t.tether.hacks < TEPPO.rope.hacks) return;
  t.tether = null;
  t.state = 'stunned';
  t.stunTimer = TEPPO.rope.stun;
  state.stats.deeds += SCORE.deeds.ropeCut;
  state.events.push({ type: 'ropeSnap', pos: { ...state.player.pos } });
}

/** Moves the diver up to `amount` toward Teppo, sliding along terrain; returns the distance moved. */
function pullDiver(state: GameState, amount: number): number {
  const p = state.player;
  const t = state.teppo;
  const dx = t.pos.x - p.pos.x;
  const dy = t.pos.y - p.pos.y;
  const dist = Math.hypot(dx, dy) || 1;
  const step = Math.min(amount, dist);
  const before = { ...p.pos };
  moveBody(state.world, p.pos, PLAYER.radius, (dx / dist) * step, (dy / dist) * step);
  return Math.hypot(p.pos.x - before.x, p.pos.y - before.y);
}

/** Tow toward the waypoint, then reel the diver in. */
function updateRope(state: GameState, dt: number): void {
  const t = state.teppo;
  const p = state.player;
  const rope = t.tether!;
  const c = TEPPO.rope;
  const dist = () => Math.hypot(p.pos.x - t.pos.x, p.pos.y - t.pos.y);

  if (rope.phase === 'tow') {
    swimToward(t, rope.waypoint, c.towSpeed, dt);
    pullDiver(state, Math.min(c.towSpeed * dt, Math.max(0, dist() - c.length)));
    rope.timer -= dt;
    if (rope.timer <= 0) rope.phase = 'reel';
    return;
  }
  const pull = c.reelSpeed * dt;
  t.vel = { x: 0, y: 0 };
  // A diver pinned against terrain is met halfway.
  if (pullDiver(state, pull) < pull / 2) swimToward(t, p.pos, c.reelSpeed, dt);
  if (dist() <= TEPPO.tether.reach) {
    state.outcome = 'dragged';
    state.events.push({ type: 'defeat', pos: { ...p.pos } });
  }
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
      swimToward(t, p.pos, TEPPO.riseSpeed, dt);
      if (dist() <= TEPPO.arriveDistance) arrive(state);
      break;
    case 'stunned':
      t.vel = { x: 0, y: 0 };
      t.stunTimer -= dt;
      if (t.stunTimer <= 0) t.state = 'fighting';
      break;
    case 'fighting': {
      if (t.tether) updateRope(state, dt);
      else if (t.action) updateAction(state, dt);
      else stalk(state, dt);

      t.boltTimer -= dt;
      if (t.boltTimer <= 0 && t.action?.phase !== 'windup') {
        t.boltTimer = TEPPO.bolt.interval[t.phase - 1];
        fireBolts(state);
      }
      // The rope suspends the other attacks and their clocks.
      if (t.tether) break;
      t.lungeTimer -= dt;
      t.spearTimer -= dt;
      if (t.lungeTimer <= 0 && !t.action) startLunge(state);
      if (t.spearTimer <= 0 && !t.action) startSpear(state);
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
    if (t.tether.damage >= TEPPO.rope.breakDamage) {
      t.tether = null;
      t.state = 'stunned';
      t.stunTimer = TEPPO.stun;
      state.stats.deeds += SCORE.deeds.ropeCut;
      state.events.push({ type: 'tetherBreak', pos: { ...t.pos } });
    }
  }
  if (t.phase === 1 && t.hp < TEPPO.hp / 2) {
    t.phase = 2;
    summonSharks(state);
    state.events.push({ type: 'phase2', pos: { ...t.pos } });
  }
}
