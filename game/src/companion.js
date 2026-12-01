// The Soot Hound: a tamed wolf that follows the survivor, fights beside
// them, and takes bites meant for them. Taming needs a hound collar
// (crafted at a workbench from a wolf pelt) and 2 raw meat offered to a
// wild wolf up close. Feed it meat to heal it; if it falls, feed it meat
// to get it back on its paws. It warms up by the campfire, like you do.
import { HOUND_HEALTH, HOUND_DAMAGE, HOUND_SPEED, HOUND_FIGHT_RANGE, HOUND_FEED_HEAL, TAME_MEAT_COST, WORLD_WIDTH, WORLD_HEIGHT } from './config.js';

const HOSTILE_KINDS = ['wolf', 'alpha', 'boar', 'bear'];

export function createCompanion(playerApi, creatures, world, audio) {
  const state = { hound: null, houndKills: 0, houndFed: 0, houndSaves: 0 };

  function nearestWildWolf(maxDistance) {
    const player = playerApi.player;
    let best = null;
    let bestDistance = Infinity;
    for (const creature of creatures.creatures) {
      if (!creature.alive || creature.kind !== 'wolf') continue;
      const distance = Math.hypot(creature.x - player.x, creature.y - player.y);
      if (distance < maxDistance && distance < bestDistance) { bestDistance = distance; best = creature; }
    }
    return best;
  }

  function tame(wolf) {
    const player = playerApi.player;
    player.inventory.meat -= TAME_MEAT_COST;
    player.hasCollar = false;
    wolf.alive = false;
    state.hound = {
      x: wolf.x, y: wolf.y, health: HOUND_HEALTH, maxHealth: HOUND_HEALTH,
      state: 'follow', attackCooldown: 0, hitFlash: 0, facing: player.facing, feedCount: 0,
    };
    world.burst(wolf.x, wolf.y - 20, '#ffd94d', 12);
    world.addFloat(wolf.x, wolf.y - 30, 'Tamed! The Soot Hound joins you.', '#ffd94d');
    audio.houndTame();
    return 'Tamed! The Soot Hound follows you now — it fights beside you.';
  }

  function feed() {
    const player = playerApi.player;
    const hound = state.hound;
    player.inventory.meat -= 1;
    hound.health = Math.min(hound.maxHealth, hound.health + HOUND_FEED_HEAL);
    hound.feedCount += 1;
    state.houndFed += 1;
    world.addFloat(hound.x, hound.y - 30, `+${HOUND_FEED_HEAL} ♥`, '#ff8a9e');
    audio.eat();
    return 'Your hound wolfs down the meat (+40 health).';
  }

  // E near a wolf or your hound: tame, feed, or revive. Returns a message
  // when it did something worth telling the player, null to fall through
  // to gathering / attacking as before.
  function interact() {
    const player = playerApi.player;
    const hound = state.hound;
    if (hound === null) {
      const wolf = nearestWildWolf(130);
      if (wolf === null) return null;
      if (!player.hasCollar) return null; // No collar: E still attacks.
      if (player.inventory.meat < TAME_MEAT_COST) return 'Taming takes 2 raw meat — hunt a boar first.';
      return tame(wolf);
    }
    const distance = Math.hypot(hound.x - player.x, hound.y - player.y);
    if (distance > 130) return null;
    if (hound.state === 'down') {
      if (player.inventory.meat < 1) return 'Your hound is down — feed it 1 meat to revive it.';
      player.inventory.meat -= 1;
      hound.health = Math.floor(hound.maxHealth / 2);
      hound.state = 'follow';
      world.addFloat(hound.x, hound.y - 30, 'Back on its paws!', '#9fe870');
      audio.heal();
      return 'Your hound staggers up — back in the fight!';
    }
    if (hound.health >= hound.maxHealth) return null;
    if (player.inventory.meat < 1) return 'Your hound is hurt — feed it 1 raw meat (E).';
    return feed();
  }

  // A bite meant for the survivor lands on the hound instead. Returns true
  // when the hit put the hound down.
  function takeHit(damage) {
    const hound = state.hound;
    if (hound === null || hound.state === 'down') return false;
    hound.health -= damage;
    hound.hitFlash = 0.3;
    if (hound.health <= 0) {
      hound.health = 0;
      hound.state = 'down';
      world.addFloat(hound.x, hound.y - 30, 'Your hound is down!', '#e5484d');
      return true;
    }
    return false;
  }

  function step(dt, events) {
    const hound = state.hound;
    if (hound === null) return;
    hound.hitFlash = Math.max(0, hound.hitFlash - dt);
    hound.attackCooldown = Math.max(0, hound.attackCooldown - dt);
    if (hound.state === 'down') return;
    const player = playerApi.player;
    const dx = player.x - hound.x;
    const dy = player.y - hound.y;
    const distanceToPlayer = Math.hypot(dx, dy);
    // A hound by the fire warms up and mends, like its survivor.
    const fire = world.nearestFire(hound.x, hound.y);
    if (fire !== null && fire.distance < 240) hound.health = Math.min(hound.maxHealth, hound.health + 2 * dt);
    // The nearest threat to its survivor is the hound's fight.
    let target = null;
    let targetDistance = Infinity;
    for (const creature of creatures.creatures) {
      if (!creature.alive || !HOSTILE_KINDS.includes(creature.kind)) continue;
      const distance = Math.hypot(creature.x - player.x, creature.y - player.y);
      if (distance < HOUND_FIGHT_RANGE && distance < targetDistance) { targetDistance = distance; target = creature; }
    }
    let moveX = 0;
    let moveY = 0;
    if (target !== null) {
      hound.state = 'fight';
      const tdx = target.x - hound.x;
      const tdy = target.y - hound.y;
      const distanceToTarget = Math.hypot(tdx, tdy);
      if (distanceToTarget > target.radius + 20) {
        moveX = tdx / Math.max(1, distanceToTarget);
        moveY = tdy / Math.max(1, distanceToTarget);
      } else if (hound.attackCooldown <= 0) {
        hound.attackCooldown = 1.0;
        const killed = creatures.damageCreature(target, HOUND_DAMAGE, hound.x, hound.y);
        world.addFloat(target.x, target.y - 30, `-${HOUND_DAMAGE}`, '#ffd94d');
        audio.hit();
        if (killed) {
          state.houndKills += 1;
          if (events && events.creatureDown) events.creatureDown(target);
        }
      }
    } else {
      hound.state = 'follow';
      if (distanceToPlayer > 170) {
        moveX = dx / Math.max(1, distanceToPlayer);
        moveY = dy / Math.max(1, distanceToPlayer);
      }
    }
    hound.x += moveX * HOUND_SPEED * dt;
    hound.y += moveY * HOUND_SPEED * dt;
    hound.x = Math.max(40, Math.min(WORLD_WIDTH - 40, hound.x));
    hound.y = Math.max(40, Math.min(WORLD_HEIGHT - 40, hound.y));
    if (Math.abs(moveX) > 0.1) hound.facing = moveX > 0 ? 1 : -1;
  }

  return { state, interact, takeHit, step };
}
