// The survivor: movement, gathering, hunger, health, warmth and stamina, the
// inventory and the hotbar. Every survival pressure in the game runs through
// here — hunger drains, cold bites at night, and being fed and warm heals.
import { PLAYER_SPEED, PLAYER_SPRINT_MULTIPLIER, PLAYER_RADIUS, GATHER_RANGE, ATTACK_RANGE, ATTACK_COOLDOWN, WOOD_PER_CHOP, STONE_PER_MINE, BERRIES_PER_PICK, HERBS_PER_PICK, HUNGER_DRAIN_PER_SECOND, HUNGER_SPRINT_MULTIPLIER, HEALTH_REGEN_PER_SECOND, WARMTH_NIGHT_DRAIN, WARMTH_RAIN_DRAIN, WARMTH_FIRE_GAIN, THIRST_DRAIN_PER_SECOND, DEHYDRATION_DAMAGE_PER_SECOND, BLIZZARD_WARMTH_DRAIN, AXE_DAMAGE, AXE_DAMAGE_UPGRADED, SPEAR_DAMAGE, SPEAR_RANGE, MEAT_HUNGER, BERRY_HUNGER, FISH_HUNGER, COOKED_FISH_HUNGER, VENISON_HUNGER, COOKED_VENISON_HUNGER, BERRY_REGROW_SECONDS, CLOAK_NIGHT_DRAIN_MULTIPLIER, CLOAK_RAIN_DRAIN_MULTIPLIER, BANDAGE_HEAL, WORLD_WIDTH, WORLD_HEIGHT } from './config.js';
import { KIND_TREE, KIND_ROCK, KIND_BERRY, KIND_HERB } from './world.js';

export function createPlayer(world) {
  const player = {
    x: world.state.clearing.x,
    y: world.state.clearing.y + 40,
    facing: 1,
    moving: false,
    sprinting: false,
    health: 100,
    maxHealth: 100,
    hunger: 100,
    thirst: 100,
    warmth: 100,
    stamina: 100,
    inventory: { wood: 0, stone: 0, berry: 0, herb: 0, meat: 0, fish: 0, pelt: 0, venison: 0, hide: 0, seedBerry: 0, seedHerb: 0 },
    hasAxe: false,
    hasTorch: false,
    hasRod: false,
    hasSpear: false,
    hasCloak: false,
    hasWaterskin: false,
    waterskinWater: 0,
    hasHoe: false,
    hasBow: false,
    hasCollar: false,
    arrows: 0,
    arrowsFletched: 0,
    drankPond: false,
    torchLit: false,
    cookedMeat: 0,
    cookedFish: 0,
    cookedVenison: 0,
    bandages: 0,
    hotbar: 0,
    attackCooldown: 0,
    gatherCooldown: 0,
    swingTimer: 0,
    gatherTarget: null,
    woodGathered: 0,
    fishCaught: 0,
    alphaSlain: 0,
    deerSlain: 0,
    bearSlain: 0,
    stagSlain: 0,
    score: 0,
    kills: 0,
    wolvesDrivenOff: 0,
  };

  function addItem(kind, amount) {
    if (kind === 'cookedMeat') { player.cookedMeat += amount; return; }
    if (kind === 'cookedFish') { player.cookedFish += amount; return; }
    if (kind === 'cookedVenison') { player.cookedVenison += amount; return; }
    if (kind === 'bandage') { player.bandages += amount; return; }
    player.inventory[kind] = (player.inventory[kind] || 0) + amount;
  }
  function hasResources(cost) {
    for (const key of Object.keys(cost)) {
      if ((player.inventory[key] || 0) < cost[key]) return false;
    }
    return true;
  }
  function spendResources(cost) {
    for (const key of Object.keys(cost)) player.inventory[key] -= cost[key];
  }
  function gatherNearest(worldRef, audio) {
    const found = worldRef.resourceAt(player.x, player.y, GATHER_RANGE + 30);
    if (found === null) return null;
    const resource = found.resource;
    if (player.gatherCooldown > 0) return resource;
    player.gatherCooldown = 0.34;
    player.swingTimer = 0.3;
    player.gatherTarget = resource;
    audio.chop();
    resource.hits += 1;
    if (resource.kind === KIND_TREE) {
      addItem('wood', WOOD_PER_CHOP);
      player.woodGathered += WOOD_PER_CHOP;
      player.score += 2;
      worldRef.addFloat(resource.x, resource.y - 30, `+${WOOD_PER_CHOP} wood`, '#ffd27a');
      worldRef.burst(resource.x, resource.y - 20, '#c98f4e', 6);
      if (resource.hits >= 3) { resource.alive = false; worldRef.burst(resource.x, resource.y - 30, '#7ec850', 14); }
    } else if (resource.kind === KIND_ROCK) {
      // Rich outcrop nodes give one extra stone per mine.
      const perMine = resource.rich ? STONE_PER_MINE + 1 : STONE_PER_MINE;
      addItem('stone', perMine);
      player.score += 2;
      worldRef.addFloat(resource.x, resource.y - 30, `+${perMine} stone${resource.rich ? ' (rich)' : ''}`, '#cfd6dd');
      worldRef.burst(resource.x, resource.y - 10, '#9aa5ad', 6);
      if (resource.hits >= (resource.hitsLeft || 3)) { resource.alive = false; worldRef.burst(resource.x, resource.y - 10, '#8b98a1', 12); }
    } else if (resource.kind === KIND_BERRY) {
      addItem('berry', BERRIES_PER_PICK);
      addItem('seedBerry', 1);
      player.score += 3;
      worldRef.addFloat(resource.x, resource.y - 24, `+${BERRIES_PER_PICK} berries +1 seed`, '#ff7a9e');
      worldRef.burst(resource.x, resource.y - 10, '#e5486f', 8);
      // The bush is spent for now — it sprouts again a day later.
      resource.alive = false;
      resource.regrowAt = worldRef.state.elapsed + BERRY_REGROW_SECONDS;
    } else if (resource.kind === KIND_HERB) {
      addItem('herb', HERBS_PER_PICK);
      addItem('seedHerb', 1);
      player.score += 3;
      worldRef.addFloat(resource.x, resource.y - 24, `+${HERBS_PER_PICK} herbs +1 seed`, '#9fe870');
      worldRef.burst(resource.x, resource.y - 10, '#5da83c', 8);
      resource.alive = false;
    } else {
      addItem('berry', 1);
      worldRef.addFloat(resource.x, resource.y - 24, '+1 flower', '#ffb3d9');
      resource.alive = false;
    }
    audio.pickup();
    return resource;
  }
  function attackNearest(creatures, audio) {
    if (player.attackCooldown > 0) return null;
    player.attackCooldown = ATTACK_COOLDOWN;
    player.swingTimer = 0.3;
    audio.swing();
    // The stone spear out-ranges and out-hits the axe.
    const damage = player.hasSpear ? SPEAR_DAMAGE : player.hasAxe ? AXE_DAMAGE_UPGRADED : AXE_DAMAGE;
    const range = player.hasSpear ? SPEAR_RANGE : ATTACK_RANGE;
    let best = null;
    let bestDistance = Infinity;
    for (const creature of creatures.creatures) {
      if (!creature.alive || creature.kind === 'crow') continue;
      const distance = Math.hypot(creature.x - player.x, creature.y - player.y);
      if (distance < range + creature.radius && distance < bestDistance) { bestDistance = distance; best = creature; }
    }
    if (best === null) return null;
    audio.hit();
    const killed = creatures.damageCreature(best, damage, player.x, player.y);
    if (killed) {
      player.kills += 1;
      player.score += 25;
      if (best.kind === 'wolf') { player.wolvesDrivenOff += 1; }
      if (best.kind === 'alpha') { player.alphaSlain += 1; player.score += 50; addItem('pelt', 1); }
      if (best.kind === 'boar') { addItem('meat', 2); }
      if (best.kind === 'deer') { player.deerSlain += 1; addItem('venison', 2); }
      if (best.kind === 'bear') { player.bearSlain += 1; player.score += 50; addItem('hide', 2); }
      if (best.kind === 'stag') { player.stagSlain += 1; player.score += 25; addItem('venison', 3); addItem('hide', 1); }
    }
    return best;
  }
  function eatBerries(audio) {
    if (player.inventory.berry <= 0) return false;
    player.inventory.berry -= 1;
    player.hunger = Math.min(100, player.hunger + BERRY_HUNGER);
    audio.eat();
    return true;
  }
  function eatCookedMeat(audio) {
    if (player.cookedMeat <= 0) return false;
    player.cookedMeat -= 1;
    player.hunger = Math.min(100, player.hunger + MEAT_HUNGER);
    player.health = Math.min(player.maxHealth, player.health + 6);
    audio.eat();
    return true;
  }
  function eatFish(audio) {
    if (player.inventory.fish <= 0) return false;
    player.inventory.fish -= 1;
    player.hunger = Math.min(100, player.hunger + FISH_HUNGER);
    audio.eat();
    return true;
  }
  function eatCookedFish(audio) {
    if (player.cookedFish <= 0) return false;
    player.cookedFish -= 1;
    player.hunger = Math.min(100, player.hunger + COOKED_FISH_HUNGER);
    player.health = Math.min(player.maxHealth, player.health + 6);
    audio.eat();
    return true;
  }
  function eatVenison(audio) {
    if (player.inventory.venison <= 0) return false;
    player.inventory.venison -= 1;
    player.hunger = Math.min(100, player.hunger + VENISON_HUNGER);
    audio.eat();
    return true;
  }
  function eatCookedVenison(audio) {
    if (player.cookedVenison <= 0) return false;
    player.cookedVenison -= 1;
    player.hunger = Math.min(100, player.hunger + COOKED_VENISON_HUNGER);
    player.health = Math.min(player.maxHealth, player.health + 6);
    audio.eat();
    return true;
  }
  function useBandage(audio) {
    if (player.bandages <= 0) return false;
    player.bandages -= 1;
    player.health = Math.min(player.maxHealth, player.health + BANDAGE_HEAL);
    audio.heal();
    return true;
  }
  function step(dt, move, worldRef, creatures, audio) {
    player.attackCooldown = Math.max(0, player.attackCooldown - dt);
    player.gatherCooldown = Math.max(0, player.gatherCooldown - dt);
    player.swingTimer = Math.max(0, player.swingTimer - dt);
    const sprinting = (move.x !== 0 || move.y !== 0) && player.stamina > 5;
    player.sprinting = sprinting;
    const speed = PLAYER_SPEED * (sprinting ? PLAYER_SPRINT_MULTIPLIER : 1);
    player.x += move.x * speed * dt;
    player.y += move.y * speed * dt;
    player.x = Math.max(30, Math.min(WORLD_WIDTH - 30, player.x));
    player.y = Math.max(30, Math.min(WORLD_HEIGHT - 30, player.y));
    player.moving = move.x !== 0 || move.y !== 0;
    if (move.x !== 0) player.facing = move.x > 0 ? 1 : -1;
    // Walls block the player.
    for (const building of worldRef.state.buildings) {
      if (building.kind !== 'wall') continue;
      const dx = player.x - building.x;
      const dy = player.y - building.y;
      const distance = Math.hypot(dx, dy);
      if (distance < PLAYER_RADIUS + 26 && distance > 0.01) {
        player.x = building.x + (dx / distance) * (PLAYER_RADIUS + 26);
        player.y = building.y + (dy / distance) * (PLAYER_RADIUS + 26);
      }
    }
    if (sprinting) player.stamina = Math.max(0, player.stamina - 14 * dt);
    else player.stamina = Math.min(100, player.stamina + 9 * dt);
    const hungerRate = HUNGER_DRAIN_PER_SECOND * (sprinting ? HUNGER_SPRINT_MULTIPLIER : 1);
    player.hunger = Math.max(0, player.hunger - hungerRate * dt);
    // Thirst drains steadily; a dry throat costs health.
    player.thirst = Math.max(0, player.thirst - THIRST_DRAIN_PER_SECOND * dt);
    if (player.thirst <= 0) player.health -= DEHYDRATION_DAMAGE_PER_SECOND * dt;
    const fire = worldRef.nearestFire(player.x, player.y);
    const nearFire = fire !== null && fire.distance < 240;
    const nearShelter = worldRef.buildingAt(player.x, player.y, 170) !== null;
    const night = worldRef.isNight();
    // The warm cloak halves how fast the night and the rain steal warmth.
    const nightDrain = WARMTH_NIGHT_DRAIN * (player.hasCloak ? CLOAK_NIGHT_DRAIN_MULTIPLIER : 1);
    const rainDrain = WARMTH_RAIN_DRAIN * (player.hasCloak ? CLOAK_RAIN_DRAIN_MULTIPLIER : 1);
    const blizzardDrain = BLIZZARD_WARMTH_DRAIN * (player.hasCloak ? CLOAK_NIGHT_DRAIN_MULTIPLIER : 1);
    if (night && !nearFire) player.warmth = Math.max(0, player.warmth - nightDrain * dt);
    else if (worldRef.state.weather === 'rain' && !nearFire && !nearShelter) player.warmth = Math.max(0, player.warmth - rainDrain * dt);
    else if (nearFire) player.warmth = Math.min(100, player.warmth + WARMTH_FIRE_GAIN * dt);
    else if (!night) player.warmth = Math.min(100, player.warmth + 2 * dt);
    // A blizzard steals warmth on top of the night cold, unless you are by
    // a fire or under a roof.
    if (worldRef.state.weather === 'blizzard' && !nearFire && !nearShelter) player.warmth = Math.max(0, player.warmth - blizzardDrain * dt);
    if (player.hunger <= 0) player.health -= 2.2 * dt;
    if (player.warmth <= 0) player.health -= 3 * dt;
    if (player.hunger > 55 && player.warmth > 40 && player.health > 0 && player.health < player.maxHealth) {
      player.health = Math.min(player.maxHealth, player.health + HEALTH_REGEN_PER_SECOND * dt * (nearShelter ? 1.8 : 1));
    }
    player.health = Math.max(0, player.health);
    if (player.torchLit) audio.setFireLevel(0.2);
    else if (nearFire) audio.setFireLevel(Math.max(0, 1 - fire.distance / 320));
    else audio.setFireLevel(0);
    return { nearFire, nearShelter, night };
  }
  return {
    player, addItem, hasResources, spendResources, gatherNearest, attackNearest,
    eatBerries, eatCookedMeat, eatFish, eatCookedFish, eatVenison, eatCookedVenison, useBandage, step,
  };
}
