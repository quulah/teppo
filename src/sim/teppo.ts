import { PLAYER, TEPPO, TILE, TIMING } from './config';
import { spawnEnemy } from './enemies';
import type { GameState, Teppo, World } from './types';
import { isSolid, moveBody, zoneBounds } from './world';

export function createTeppo(world: World): Teppo {
  const lair = zoneBounds(world, 'lair');
  return {
    state: 'waiting',
    pos: { x: (world.width * TILE) / 2, y: (lair.top + lair.bottom) / 2 },
    hp: TEPPO.hp,
    phase: 1,
    tether: null,
    warned: false,
    boltTimer: 0,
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
  t.tetherTimer = TEPPO.tether.interval[0];
  state.events.push({ type: 'teppoArrives', pos: { ...t.pos } });
}

/** Teppo ignores terrain: he has to be able to reach the diver anywhere. */
function approach(state: GameState, speed: number, dt: number): void {
  const t = state.teppo;
  const dx = state.player.pos.x - t.pos.x;
  const dy = state.player.pos.y - t.pos.y;
  const dist = Math.hypot(dx, dy) || 1;
  const move = Math.min(speed * dt, dist);
  t.pos.x += (dx / dist) * move;
  t.pos.y += (dy / dist) * move;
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

export function updateTeppo(state: GameState, dt: number): void {
  const t = state.teppo;
  const p = state.player;
  const dist = () => Math.hypot(p.pos.x - t.pos.x, p.pos.y - t.pos.y);

  switch (t.state) {
    case 'waiting':
      if (p.pos.y >= zoneBounds(state.world, 'lair').top) arrive(state);
      else if (state.time >= TIMING.teppoArrival) t.state = 'rising';
      else if (!t.warned && state.time >= TIMING.teppoWarning) {
        t.warned = true;
        state.events.push({ type: 'teppoWarning' });
      }
      break;
    case 'rising':
      approach(state, TEPPO.riseSpeed, dt);
      if (dist() <= TEPPO.arriveDistance) arrive(state);
      break;
    case 'stunned':
      t.stunTimer -= dt;
      if (t.stunTimer <= 0) t.state = 'fighting';
      break;
    case 'fighting': {
      if (dist() > (t.tether ? TEPPO.tether.reach : TEPPO.hoverDistance))
        approach(state, TEPPO.speed, dt);
      t.boltTimer -= dt;
      if (t.boltTimer <= 0) {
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
