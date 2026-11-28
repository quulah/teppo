import { ENEMIES, HIT, INK } from './config';
import type { Enemy, EnemyKind, Facing, GameState, Vec } from './types';
import { lineOfSight, moveBody } from './world';

export function spawnEnemy(kind: EnemyKind, pos: Vec): Enemy {
  return {
    kind,
    pos: { ...pos },
    home: { ...pos },
    spawn: { ...pos },
    facing: 1,
    hp: ENEMIES[kind].hp,
    hostile: false,
    vel: { x: 0, y: 0 },
    timer: 0,
    chase: 0,
    flee: 0,
    stun: 0,
    windup: 0,
  };
}

/** Whether the enemy keeps the danger mood going. An anglerfish counts while the diver is at its lure, not only mid-lunge. */
export function threatens(state: GameState, enemy: Enemy): boolean {
  switch (enemy.kind) {
    case 'shark':
    case 'squid':
      return enemy.hostile;
    case 'anglerfish': {
      if (enemy.hostile) return true;
      const { pos } = state.player;
      return (
        Math.hypot(pos.x - enemy.pos.x, pos.y - enemy.pos.y) < ENEMIES.anglerfish.trigger &&
        lineOfSight(state.world, enemy.pos, pos)
      );
    }
    default:
      return false;
  }
}

/** Called when the enemy's contact hurt the diver. */
export function onBite(enemy: Enemy): void {
  if (enemy.kind !== 'shark') return;
  const c = ENEMIES.shark;
  enemy.chase = Math.max(enemy.chase, c.chewTime);
  enemy.timer = c.giveUp;
}

/** Leaves a stationary cloud, but only when no jet is already under way. */
function startJet(state: GameState, enemy: Enemy): void {
  if (enemy.flee > 0) return;
  enemy.flee = ENEMIES.squid.jetTime;
  const c = INK.jetCloud;
  state.inkClouds.push({
    pos: { ...enemy.pos },
    vel: { x: 0, y: 0 },
    radius: c.radiusStart,
    radiusStart: c.radiusStart,
    radiusEnd: c.radiusEnd,
    age: 0,
    life: c.life,
    hit: false,
  });
}

function patrol(state: GameState, enemy: Enemy, speed: number, range: number, dt: number): void {
  const before = enemy.pos.x;
  moveBody(state.world, enemy.pos, ENEMIES[enemy.kind].radius, enemy.facing * speed * dt, 0);
  const offset = enemy.pos.x - enemy.home.x;
  if (Math.abs(offset) > range) enemy.facing = offset > 0 ? -1 : 1;
  else if (enemy.pos.x === before) enemy.facing = -enemy.facing as Facing;
}

function swimToward(state: GameState, enemy: Enemy, target: Vec, speed: number, dt: number): void {
  const dx = target.x - enemy.pos.x;
  const dy = target.y - enemy.pos.y;
  const dist = Math.hypot(dx, dy) || 1;
  moveBody(
    state.world,
    enemy.pos,
    ENEMIES[enemy.kind].radius,
    (dx / dist) * Math.min(speed * dt, dist),
    (dy / dist) * Math.min(speed * dt, dist),
  );
  if (dx !== 0) enemy.facing = dx > 0 ? 1 : -1;
}

function swimAway(state: GameState, enemy: Enemy, from: Vec, speed: number, dt: number): void {
  const dx = enemy.pos.x - from.x;
  const dy = enemy.pos.y - from.y;
  const dist = Math.hypot(dx, dy) || 1;
  swimToward(
    state,
    enemy,
    { x: enemy.pos.x + (dx / dist) * speed * dt, y: enemy.pos.y + (dy / dist) * speed * dt },
    speed,
    dt,
  );
}

export function updateEnemies(state: GameState, dt: number): void {
  const { world, player } = state;
  for (const enemy of state.enemies) {
    if (enemy.stun > 0) {
      enemy.stun -= dt;
      continue;
    }
    const dx = player.pos.x - enemy.pos.x;
    const dy = player.pos.y - enemy.pos.y;
    const dist = Math.hypot(dx, dy);

    switch (enemy.kind) {
      case 'jellyfish': {
        const c = ENEMIES.jellyfish;
        // home.x doubles as a per-jellyfish phase so they do not bob in unison.
        const vy = Math.cos(state.time * c.bobSpeed + enemy.home.x) * c.bobRange * c.bobSpeed;
        moveBody(world, enemy.pos, c.radius, 0, vy * dt);
        break;
      }
      case 'turtle': {
        const c = ENEMIES.turtle;
        // timer: chase time left while hostile, calm-down left otherwise.
        enemy.timer -= dt;
        if (!enemy.hostile && enemy.timer <= 0 && dist < c.disturbRadius) {
          enemy.hostile = true;
          enemy.timer = c.giveUp;
        }
        if (
          enemy.hostile &&
          (enemy.timer <= 0 ||
            Math.hypot(enemy.pos.x - enemy.home.x, enemy.pos.y - enemy.home.y) > c.leash)
        ) {
          enemy.hostile = false;
          enemy.timer = c.calmDown;
        }
        if (enemy.hostile) swimToward(state, enemy, player.pos, c.speed, dt);
        else if (Math.abs(enemy.pos.y - enemy.home.y) > 1)
          swimToward(state, enemy, enemy.home, c.patrolSpeed, dt);
        else patrol(state, enemy, c.patrolSpeed, c.patrolRange, dt);
        break;
      }
      case 'shark': {
        const c = ENEMIES.shark;
        // timer: seconds left without line of sight while hostile, seconds stalled while returning.
        enemy.chase -= dt;
        if (!enemy.hostile) {
          if (
            enemy.chase <= 0 &&
            dist < c.sight &&
            Math.hypot(player.pos.x - enemy.spawn.x, player.pos.y - enemy.spawn.y) < c.territory &&
            lineOfSight(world, enemy.pos, player.pos)
          ) {
            enemy.hostile = true;
            enemy.timer = c.giveUp;
            enemy.chase = c.maxChase;
          }
        } else {
          if (lineOfSight(world, enemy.pos, player.pos)) enemy.timer = c.giveUp;
          else enemy.timer -= dt;
          const outside =
            Math.hypot(enemy.pos.x - enemy.spawn.x, enemy.pos.y - enemy.spawn.y) > c.territory;
          if (enemy.timer <= 0 || enemy.chase <= 0 || dist > c.leash || outside) {
            enemy.hostile = false;
            enemy.timer = 0;
            enemy.chase = c.calmDown;
          }
        }
        if (enemy.hostile) swimToward(state, enemy, player.pos, c.speed, dt);
        else if (
          Math.abs(enemy.pos.y - enemy.home.y) > 1 ||
          Math.abs(enemy.pos.x - enemy.home.x) > c.patrolRange + 1
        ) {
          const before = Math.hypot(enemy.home.x - enemy.pos.x, enemy.home.y - enemy.pos.y);
          swimToward(state, enemy, enemy.home, c.patrolSpeed, dt);
          const after = Math.hypot(enemy.home.x - enemy.pos.x, enemy.home.y - enemy.pos.y);
          enemy.timer = (before - after) / dt < c.stallSpeed ? enemy.timer + dt : 0;
          // Blocked on the way back: patrol from here instead of grinding against terrain.
          if (enemy.timer >= c.stallTime) {
            enemy.home = { ...enemy.pos };
            enemy.timer = 0;
          }
        } else patrol(state, enemy, c.patrolSpeed, c.patrolRange, dt);
        break;
      }
      case 'squid': {
        const c = ENEMIES.squid;
        enemy.timer -= dt;
        if (dist < c.jetTrigger) startJet(state, enemy);
        if (enemy.flee > 0) {
          enemy.flee -= dt;
          enemy.hostile = false;
          swimAway(state, enemy, player.pos, c.jetSpeed, dt);
          break;
        }
        enemy.hostile = dist < c.sight && lineOfSight(world, enemy.pos, player.pos);
        if (!enemy.hostile) {
          patrol(state, enemy, c.patrolSpeed, c.patrolRange, dt);
          break;
        }
        if (dist > c.maxRange) swimToward(state, enemy, player.pos, c.speed, dt);
        else if (dist < c.minRange) swimAway(state, enemy, player.pos, c.speed, dt);
        else {
          // Perpendicular to the line to the diver.
          moveBody(
            world,
            enemy.pos,
            c.radius,
            (-dy / dist) * c.strafeSpeed * dt,
            (dx / dist) * c.strafeSpeed * dt,
          );
        }
        enemy.facing = dx >= 0 ? 1 : -1;
        if (enemy.timer <= 0) {
          enemy.timer = c.spitInterval;
          state.inkClouds.push({
            pos: { ...enemy.pos },
            vel: { x: (dx / dist) * INK.speed, y: (dy / dist) * INK.speed },
            radius: INK.radiusStart,
            radiusStart: INK.radiusStart,
            radiusEnd: INK.radiusEnd,
            age: 0,
            life: INK.life,
            hit: false,
          });
          state.events.push({ type: 'inkSpit', pos: { ...enemy.pos } });
        }
        break;
      }
      case 'anglerfish': {
        const c = ENEMIES.anglerfish;
        if (enemy.windup > 0) {
          // Committed: the aim in `vel` was locked when the windup began.
          const speed = Math.hypot(enemy.vel.x, enemy.vel.y) || 1;
          moveBody(
            world,
            enemy.pos,
            c.radius,
            (-enemy.vel.x / speed) * c.windupRecoil * dt,
            (-enemy.vel.y / speed) * c.windupRecoil * dt,
          );
          enemy.windup -= dt;
          if (enemy.windup <= 0) {
            enemy.windup = 0;
            enemy.hostile = true;
            enemy.timer = c.lungeTime;
          }
          break;
        }
        enemy.timer -= dt;
        if (enemy.hostile) {
          moveBody(world, enemy.pos, c.radius, enemy.vel.x * dt, enemy.vel.y * dt);
          if (enemy.timer <= 0) {
            enemy.hostile = false;
            enemy.timer = c.rest;
          }
        } else if (
          enemy.timer <= 0 &&
          dist > 0 &&
          dist < c.trigger &&
          lineOfSight(world, enemy.pos, player.pos)
        ) {
          enemy.windup = c.windup;
          enemy.vel = { x: (dx / dist) * c.lungeSpeed, y: (dy / dist) * c.lungeSpeed };
          if (dx !== 0) enemy.facing = dx > 0 ? 1 : -1;
          state.events.push({ type: 'anglerWindup', pos: { ...enemy.pos } });
        }
        break;
      }
    }
  }
}

/** `dirX` is the direction of the blow, for knockback. Removes the enemy from the state on death. */
export function damageEnemy(state: GameState, enemy: Enemy, amount: number, dirX: number): void {
  const c = ENEMIES[enemy.kind];
  enemy.hp -= amount;
  enemy.stun = HIT.stun;
  if (enemy.kind === 'turtle' && !enemy.hostile) {
    enemy.hostile = true;
    enemy.timer = ENEMIES.turtle.giveUp;
  }
  if (enemy.kind === 'squid' && enemy.hp > 0) startJet(state, enemy);
  moveBody(state.world, enemy.pos, c.radius, Math.sign(dirX) * HIT.knockback, 0);
  state.events.push({ type: 'hit', pos: { ...enemy.pos } });
  if (enemy.hp <= 0) {
    state.enemies.splice(state.enemies.indexOf(enemy), 1);
    state.stats.kills += c.points;
    state.events.push({ type: 'kill', pos: { ...enemy.pos }, enemy: enemy.kind });
  }
}
