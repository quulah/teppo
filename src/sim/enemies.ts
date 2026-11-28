import { ENEMIES, HIT, INK } from './config';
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
    chase: 0,
    flee: 0,
    stun: 0,
  };
}

/** Called when the enemy's contact hurt the diver. */
export function onBite(enemy: Enemy): void {
  if (enemy.kind === 'shark') enemy.flee = ENEMIES.shark.backOff;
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
        // timer: seconds left without line of sight while hostile.
        enemy.chase -= dt;
        if (!enemy.hostile) {
          if (enemy.chase <= 0 && dist < c.sight && lineOfSight(world, enemy.pos, player.pos)) {
            enemy.hostile = true;
            enemy.timer = c.giveUp;
            enemy.chase = c.maxChase;
          }
        } else {
          if (lineOfSight(world, enemy.pos, player.pos)) enemy.timer = c.giveUp;
          else enemy.timer -= dt;
          if (enemy.timer <= 0 || enemy.chase <= 0 || dist > c.leash) {
            // Patrol restarts where the chase ended, or the shark would grind against walls going back.
            enemy.hostile = false;
            enemy.home = { ...enemy.pos };
            enemy.chase = c.calmDown;
            enemy.flee = 0;
          }
        }
        if (enemy.hostile && enemy.flee > 0) {
          enemy.flee -= dt;
          swimAway(state, enemy, player.pos, c.speed, dt);
        } else if (enemy.hostile) swimToward(state, enemy, player.pos, c.speed, dt);
        else patrol(state, enemy, c.patrolSpeed, c.patrolRange, dt);
        break;
      }
      case 'squid': {
        const c = ENEMIES.squid;
        enemy.timer -= dt;
        if (enemy.flee <= 0 && dist < c.jetTrigger) enemy.flee = c.jetTime;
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
          state.projectiles.push({
            from: 'enemy',
            pos: { ...enemy.pos },
            vel: { x: (dx / dist) * INK.speed, y: (dy / dist) * INK.speed },
            damage: INK.damage,
            life: INK.life,
          });
          state.events.push({ type: 'inkSpit', pos: { ...enemy.pos } });
        }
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
  if (enemy.kind === 'turtle' && !enemy.hostile) {
    enemy.hostile = true;
    enemy.timer = ENEMIES.turtle.giveUp;
  }
  if (enemy.kind === 'squid') enemy.flee = ENEMIES.squid.jetTime;
  moveBody(state.world, enemy.pos, c.radius, Math.sign(dirX) * HIT.knockback, 0);
  state.events.push({ type: 'hit', pos: { ...enemy.pos } });
  if (enemy.hp <= 0) {
    state.enemies.splice(state.enemies.indexOf(enemy), 1);
    state.stats.kills += c.points;
    state.events.push({ type: 'kill', pos: { ...enemy.pos }, enemy: enemy.kind });
  }
}
