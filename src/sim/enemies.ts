import { ENEMIES, HIT } from './config';
import type { Enemy, EnemyKind, Facing, GameState, Vec } from './types';
import { lineOfSight, moveBody } from './world';

export function spawnEnemy(kind: EnemyKind, pos: Vec): Enemy {
  return {
    kind,
    pos: { ...pos },
    home: { ...pos },
    facing: 1,
    hp: ENEMIES[kind].hp,
    hostile: false,
    vel: { x: 0, y: 0 },
    timer: 0,
    stun: 0,
  };
}

function patrol(state: GameState, enemy: Enemy, speed: number, range: number, dt: number): void {
  const before = enemy.pos.x;
  moveBody(state.world, enemy.pos, ENEMIES[enemy.kind].radius, enemy.facing * speed * dt, 0);
  const offset = enemy.pos.x - enemy.home.x;
  if (Math.abs(offset) > range) enemy.facing = offset > 0 ? -1 : 1;
  else if (enemy.pos.x === before) enemy.facing = -enemy.facing as Facing;
}

function chase(state: GameState, enemy: Enemy, speed: number, dt: number): void {
  const dx = state.player.pos.x - enemy.pos.x;
  const dy = state.player.pos.y - enemy.pos.y;
  const dist = Math.hypot(dx, dy) || 1;
  moveBody(
    state.world,
    enemy.pos,
    ENEMIES[enemy.kind].radius,
    (dx / dist) * speed * dt,
    (dy / dist) * speed * dt,
  );
  if (dx !== 0) enemy.facing = dx > 0 ? 1 : -1;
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
        if (dist < c.disturbRadius) enemy.hostile = true;
        if (enemy.hostile) chase(state, enemy, c.speed, dt);
        else patrol(state, enemy, c.patrolSpeed, c.patrolRange, dt);
        break;
      }
      case 'shark': {
        const c = ENEMIES.shark;
        const sees = dist < c.sight && lineOfSight(world, enemy.pos, player.pos);
        // Patrol restarts where the chase ended, or the shark would grind against walls going back.
        if (enemy.hostile && !sees) enemy.home = { ...enemy.pos };
        enemy.hostile = sees;
        if (sees) chase(state, enemy, c.speed, dt);
        else patrol(state, enemy, c.patrolSpeed, c.patrolRange, dt);
        break;
      }
      case 'anglerfish': {
        const c = ENEMIES.anglerfish;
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
          enemy.hostile = true;
          enemy.timer = c.lungeTime;
          enemy.vel = { x: (dx / dist) * c.lungeSpeed, y: (dy / dist) * c.lungeSpeed };
          if (dx !== 0) enemy.facing = dx > 0 ? 1 : -1;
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
  if (enemy.kind === 'turtle') enemy.hostile = true;
  moveBody(state.world, enemy.pos, c.radius, Math.sign(dirX) * HIT.knockback, 0);
  state.events.push({ type: 'hit', pos: { ...enemy.pos } });
  if (enemy.hp <= 0) {
    state.enemies.splice(state.enemies.indexOf(enemy), 1);
    state.stats.kills += c.points;
    state.events.push({ type: 'kill', pos: { ...enemy.pos }, enemy: enemy.kind });
  }
}
