// The valley's creatures: grey wolves that hunt at night, brown boars that
// charge when provoked, and black crows that circle overhead and steal berries.
// Each kind moves, looks and threatens differently, and each drops or teaches
// something different.
import { WOLF_HEALTH, WOLF_DAMAGE, WOLF_SPEED, ALPHA_WOLF_HEALTH, ALPHA_WOLF_DAMAGE, ALPHA_WOLF_SPEED, BOAR_HEALTH, BOAR_DAMAGE, BOAR_SPEED, DEER_HEALTH, DEER_SPEED, DEER_FLEE_RANGE, BEAR_HEALTH, BEAR_DAMAGE, BEAR_SPEED, STAG_HEALTH, STAG_SPEED, STAG_FLEE_RANGE, SPIKE_DAMAGE, WORLD_WIDTH, WORLD_HEIGHT } from './config.js';
import { makeSeededRandom, randomRange } from './random.js';

export const CREATURE_WOLF = 'wolf';
export const CREATURE_ALPHA = 'alpha';
export const CREATURE_BOAR = 'boar';
export const CREATURE_CROW = 'crow';
export const CREATURE_DEER = 'deer';
export const CREATURE_BEAR = 'bear';
export const CREATURE_STAG = 'stag';

export function createCreatures() {
  const random = makeSeededRandom(777);
  const creatures = [];
  let id = 1;

  function spawn(kind, x, y) {
    const base = { id: id++, kind, x, y, vx: 0, vy: 0, facing: 1, state: 'wander', stateTimer: 2 + random() * 3, attackCooldown: 0, hitFlash: 0, alive: true };
    if (kind === CREATURE_WOLF) { base.health = WOLF_HEALTH; base.maxHealth = WOLF_HEALTH; base.speed = WOLF_SPEED; base.radius = 22; }
    if (kind === CREATURE_ALPHA) { base.health = ALPHA_WOLF_HEALTH; base.maxHealth = ALPHA_WOLF_HEALTH; base.speed = ALPHA_WOLF_SPEED; base.radius = 30; }
    if (kind === CREATURE_BOAR) { base.health = BOAR_HEALTH; base.maxHealth = BOAR_HEALTH; base.speed = BOAR_SPEED; base.radius = 26; }
    if (kind === CREATURE_DEER) { base.health = DEER_HEALTH; base.maxHealth = DEER_HEALTH; base.speed = DEER_SPEED; base.radius = 20; }
    if (kind === CREATURE_BEAR) { base.health = BEAR_HEALTH; base.maxHealth = BEAR_HEALTH; base.speed = BEAR_SPEED; base.radius = 34; }
    if (kind === CREATURE_STAG) { base.health = STAG_HEALTH; base.maxHealth = STAG_HEALTH; base.speed = STAG_SPEED; base.radius = 22; }
    if (kind === CREATURE_CROW) { base.health = 10; base.maxHealth = 10; base.speed = 150; base.radius = 14; base.altitude = 60 + random() * 40; }
    creatures.push(base);
    return base;
  }

  function seedHerd() {
    spawn(CREATURE_BOAR, 620, 420);
    spawn(CREATURE_BOAR, 1980, 1150);
    spawn(CREATURE_BOAR, 1500, 300);
    spawn(CREATURE_DEER, 900, 500);
    spawn(CREATURE_DEER, 1700, 900);
    spawn(CREATURE_DEER, 700, 1400);
    spawn(CREATURE_STAG, 1100, 650);
    spawn(CREATURE_STAG, 1900, 700);
    spawn(CREATURE_CROW, 1300, 700);
    spawn(CREATURE_CROW, 900, 1200);
  }

  // A new deer wanders in at dawn while the herd is thin.
  function spawnDeer() {
    const angle = random() * Math.PI * 2;
    const x = Math.max(80, Math.min(WORLD_WIDTH - 80, 1300 + Math.cos(angle) * (500 + random() * 500)));
    const y = Math.max(80, Math.min(WORLD_HEIGHT - 80, 950 + Math.sin(angle) * (300 + random() * 400)));
    return spawn(CREATURE_DEER, x, y);
  }

  // A stag wanders in at dawn while none is left in the vale — the hunt
  // is always worth coming back for.
  function spawnStag() {
    const angle = random() * Math.PI * 2;
    const x = Math.max(80, Math.min(WORLD_WIDTH - 80, 1300 + Math.cos(angle) * (600 + random() * 500)));
    const y = Math.max(80, Math.min(WORLD_HEIGHT - 80, 950 + Math.sin(angle) * (350 + random() * 400)));
    return spawn(CREATURE_STAG, x, y);
  }

  // From night 3 a bear prowls the vale: slow, very strong, unafraid of
  // fire, and worth two hides. Only one hunts at a time.
  function spawnBear(day, playerX, playerY) {
    if (day < 3) return null;
    if (creatures.some((c) => c.kind === CREATURE_BEAR && c.alive)) return null;
    const angle = random() * Math.PI * 2;
    const distance = 560 + random() * 200;
    const x = Math.max(60, Math.min(WORLD_WIDTH - 60, playerX + Math.cos(angle) * distance));
    const y = Math.max(60, Math.min(WORLD_HEIGHT - 60, playerY + Math.sin(angle) * distance));
    const bear = spawn(CREATURE_BEAR, x, y);
    bear.state = 'hunt';
    return bear;
  }

  function spawnNightWolves(day, playerX, playerY) {
    const count = Math.min(2 + day, 5);
    const existing = creatures.filter((c) => c.kind === CREATURE_WOLF && c.alive).length;
    for (let i = existing; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const distance = 620 + random() * 200;
      const x = Math.max(60, Math.min(WORLD_WIDTH - 60, playerX + Math.cos(angle) * distance));
      const y = Math.max(60, Math.min(WORLD_HEIGHT - 60, playerY + Math.sin(angle) * distance));
      const wolf = spawn(CREATURE_WOLF, x, y);
      wolf.state = 'hunt';
    }
  }

  function distanceToFire(creature, world) {
    const light = world.nearestLight(creature.x, creature.y);
    return light === null ? Infinity : light.distance;
  }

  function step(dt, player, world, events) {
    const night = world.isNight();
    for (const creature of creatures) {
      if (!creature.alive) continue;
      creature.hitFlash = Math.max(0, creature.hitFlash - dt);
      creature.attackCooldown = Math.max(0, creature.attackCooldown - dt);
      creature.stateTimer -= dt;
      const dx = player.x - creature.x;
      const dy = player.y - creature.y;
      const distanceToPlayer = Math.hypot(dx, dy);
      const fireDistance = distanceToFire(creature, world);
      if (creature.kind === CREATURE_CROW) {
        creature.state = 'fly';
        const cx = 1300 + Math.cos(world.state.elapsed * 0.12 + creature.id) * 420;
        const cy = 800 + Math.sin(world.state.elapsed * 0.17 + creature.id * 2) * 300;
        creature.x += (cx - creature.x) * dt * 0.5;
        creature.y += (cy - creature.y) * dt * 0.5;
        creature.facing = cx > creature.x ? 1 : -1;
        if (distanceToPlayer < 90 && creature.stateTimer <= 0) {
          creature.x += (creature.x - player.x) * dt * 2;
          creature.y += (creature.y - player.y) * dt * 2;
          creature.stateTimer = 1.5;
          events.crowCaw();
        }
        continue;
      }
      const fireScares = creature.kind === CREATURE_WOLF && fireDistance < 150;
      if (creature.kind === CREATURE_DEER) {
        // Deer are prey: they bolt when you get close, and only settle
        // back to grazing once you are well away.
        if (distanceToPlayer < DEER_FLEE_RANGE) creature.state = 'flee';
        else if (creature.state === 'flee' && distanceToPlayer > 320) creature.state = 'wander';
        else if (creature.stateTimer <= 0 && creature.state !== 'flee') { creature.state = 'wander'; creature.stateTimer = 2 + random() * 4; }
      } else if (creature.kind === CREATURE_STAG) {
        // Stags are wilder than deer: they keep a longer distance, run
        // faster, and only settle once you are far out of bowshot.
        if (distanceToPlayer < STAG_FLEE_RANGE) creature.state = 'flee';
        else if (creature.state === 'flee' && distanceToPlayer > 430) creature.state = 'wander';
        else if (creature.stateTimer <= 0 && creature.state !== 'flee') { creature.state = 'wander'; creature.stateTimer = 2 + random() * 4; }
      } else if (creature.kind === CREATURE_BEAR) {
        // The bear hunts at night or when you blunder close, and it does
        // not fear firelight.
        if (night || distanceToPlayer < 420) creature.state = 'hunt';
        else if (creature.stateTimer <= 0) { creature.state = 'wander'; creature.stateTimer = 2 + random() * 3; }
      } else if (creature.kind === CREATURE_WOLF || creature.kind === CREATURE_ALPHA) {
        // The alpha never fears firelight — it keeps coming.
        if (night || distanceToPlayer < 420) creature.state = 'hunt';
        else if (creature.stateTimer <= 0) { creature.state = 'wander'; creature.stateTimer = 2 + random() * 3; }
      }
      if (creature.kind === CREATURE_BOAR) {
        if (creature.state === 'charge' && distanceToPlayer > 520) creature.state = 'wander';
        else if (creature.state !== 'charge' && distanceToPlayer < 130 && player.moving) creature.state = 'charge';
        else if (creature.stateTimer <= 0 && creature.state !== 'charge') { creature.state = 'wander'; creature.stateTimer = 2 + random() * 4; }
      }
      let moveX = 0;
      let moveY = 0;
      let speed = creature.speed * 0.35;
      if (creature.state === 'flee') {
        // A fleeing deer runs straight away from the threat.
        speed = creature.speed;
        moveX = -dx / Math.max(1, distanceToPlayer);
        moveY = -dy / Math.max(1, distanceToPlayer);
      } else if (creature.state === 'hunt' || creature.state === 'charge') {
        speed = creature.speed;
        moveX = dx / Math.max(1, distanceToPlayer);
        moveY = dy / Math.max(1, distanceToPlayer);
        if (fireScares && creature.kind === CREATURE_WOLF) {
          moveX = -moveX * 0.8;
          moveY = -moveY * 0.8;
          speed = creature.speed * 0.7;
        }
      } else if (creature.state === 'wander') {
        if (creature.stateTimer <= 0) {
          const angle = random() * Math.PI * 2;
          creature.wanderX = Math.cos(angle);
          creature.wanderY = Math.sin(angle);
          creature.stateTimer = 2 + random() * 3;
        }
        moveX = creature.wanderX || 0;
        moveY = creature.wanderY || 0;
      }
      creature.x += moveX * speed * dt;
      creature.y += moveY * speed * dt;
      creature.x = Math.max(40, Math.min(WORLD_WIDTH - 40, creature.x));
      creature.y = Math.max(40, Math.min(WORLD_HEIGHT - 40, creature.y));
      if (Math.abs(moveX) > 0.1) creature.facing = moveX > 0 ? 1 : -1;
      // Walls block, spikes hurt.
      for (const building of world.state.buildings) {
        const bd = Math.hypot(building.x - creature.x, building.y - creature.y);
        if (building.kind === 'wall' && bd < 46) {
          creature.x += (creature.x - building.x) / Math.max(1, bd) * (46 - bd);
          creature.y += (creature.y - building.y) / Math.max(1, bd) * (46 - bd);
        }
        if (building.kind === 'spikes' && bd < 34 && creature.attackCooldown <= 0) {
          creature.health -= SPIKE_DAMAGE;
          creature.hitFlash = 0.25;
          creature.attackCooldown = 1;
          creature.x += (creature.x - building.x) / Math.max(1, bd) * 60;
          creature.y += (creature.y - building.y) / Math.max(1, bd) * 60;
          events.spikeHit(creature);
          if (creature.health <= 0) { creature.alive = false; events.creatureDown(creature); }
        }
      }
      if (distanceToPlayer < creature.radius + 24 && creature.attackCooldown <= 0 && creature.state !== 'fly' && creature.kind !== CREATURE_DEER && creature.kind !== CREATURE_STAG) {
        creature.attackCooldown = 1.1;
        const damage = creature.kind === CREATURE_WOLF ? WOLF_DAMAGE : creature.kind === CREATURE_ALPHA ? ALPHA_WOLF_DAMAGE : creature.kind === CREATURE_BEAR ? BEAR_DAMAGE : BOAR_DAMAGE;
        events.creatureAttack(creature, damage);
      }
    }
    for (let i = creatures.length - 1; i >= 0; i -= 1) {
      if (!creatures[i].alive && creatures[i].kind !== CREATURE_CROW) creatures.splice(i, 1);
    }
  }

  function damageCreature(creature, amount, fromX, fromY) {
    creature.health -= amount;
    creature.hitFlash = 0.25;
    const dx = creature.x - fromX;
    const dy = creature.y - fromY;
    const distance = Math.max(1, Math.hypot(dx, dy));
    creature.x += (dx / distance) * 46;
    creature.y += (dy / distance) * 46;
    if (creature.health <= 0) {
      creature.alive = false;
      return true;
    }
    if (creature.kind === CREATURE_BOAR) creature.state = 'charge';
    if (creature.kind === CREATURE_DEER) creature.state = 'flee';
    if (creature.kind === CREATURE_STAG) creature.state = 'flee';
    if (creature.kind === CREATURE_WOLF || creature.kind === CREATURE_ALPHA) creature.state = 'hunt';
    return false;
  }

  return { creatures, spawn, seedHerd, spawnDeer, spawnStag, spawnBear, spawnNightWolves, step, damageCreature };
}
