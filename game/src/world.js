// The valley itself: seeded terrain, resources, buildings, the day/night clock
// and the weather. Everything the player gathers or builds lives here, and the
// clock drives what is safe: wolves come out at night, rain steals warmth.
import { WORLD_SEED, WORLD_WIDTH, WORLD_HEIGHT, TILE, DAY_LENGTH_SECONDS, START_TIME_OF_DAY, CAMPFIRE_LIGHT_RADIUS } from './config.js';
import { makeSeededRandom, randomRange, randomPick } from './random.js';

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BERRY = 'berry';
export const KIND_HERB = 'herb';
export const KIND_FLOWER = 'flower';

export function createWorld() {
  const random = makeSeededRandom(WORLD_SEED);
  const cols = Math.floor(WORLD_WIDTH / TILE);
  const rows = Math.floor(WORLD_HEIGHT / TILE);
  const ground = [];
  for (let y = 0; y < rows; y += 1) {
    const row = [];
    for (let x = 0; x < cols; x += 1) {
      const n = Math.sin(x * 0.35 + 2) * Math.cos(y * 0.3 - 1) + random() * 0.5;
      let type = 'grass';
      if (n > 1.15) type = 'meadow';
      else if (n < -0.9) type = 'dry';
      // The pine grove: a darker, denser corner in the south-east, where the
      // pond sits at its edge and a rocky outcrop holds richer stone.
      if (x * TILE > 1750 && y * TILE > 1050) type = 'pinegrove';
      row.push(type);
    }
    ground.push(row);
  }
  const pond = { x: WORLD_WIDTH * 0.78, y: WORLD_HEIGHT * 0.68, radius: 190 };
  const clearing = { x: WORLD_WIDTH * 0.5, y: WORLD_HEIGHT * 0.5, radius: 260 };
  const resources = [];
  let id = 1;
  function farFromClearing(x, y, margin) {
    const dx = x - clearing.x;
    const dy = y - clearing.y;
    return Math.hypot(dx, dy) > clearing.radius + margin;
  }
  function farFromPond(x, y, margin) {
    const dx = x - pond.x;
    const dy = y - pond.y;
    return Math.hypot(dx, dy) > pond.radius + margin;
  }
  for (let i = 0; i < 90; i += 1) {
    const x = randomRange(random, 80, WORLD_WIDTH - 80);
    const y = randomRange(random, 80, WORLD_HEIGHT - 80);
    if (!farFromPond(x, y, 30)) continue;
    const kind = random() < 0.55 ? KIND_TREE : randomPick(random, [KIND_TREE, KIND_TREE, KIND_ROCK, KIND_BERRY, KIND_HERB, KIND_FLOWER]);
    const resource = { id: id++, kind, x, y, hits: 0, alive: true, variant: Math.floor(random() * 3), sway: random() * Math.PI * 2 };
    if (kind === KIND_TREE) resource.hitsLeft = 3;
    if (kind === KIND_ROCK) resource.hitsLeft = 3;
    if (kind === KIND_BERRY) resource.amount = 3;
    if (kind === KIND_HERB) resource.amount = 2;
    resources.push(resource);
  }
  // A ring of pines marks the treeline around the starting clearing.
  for (let i = 0; i < 26; i += 1) {
    const angle = (i / 26) * Math.PI * 2 + random() * 0.2;
    const radius = clearing.radius + 60 + random() * 90;
    resources.push({ id: id++, kind: KIND_TREE, x: clearing.x + Math.cos(angle) * radius, y: clearing.y + Math.sin(angle) * radius, hits: 0, alive: true, variant: Math.floor(random() * 3), sway: random() * Math.PI * 2, hitsLeft: 3 });
  }
  // The pine grove: a dense stand of tall pines in the south-east corner,
  // around the pond, so it reads as a different place from the open vale.
  for (let i = 0; i < 18; i += 1) {
    const x = randomRange(random, 1800, WORLD_WIDTH - 90);
    const y = randomRange(random, 1100, WORLD_HEIGHT - 90);
    if (!farFromPond(x, y, 20)) continue;
    resources.push({ id: id++, kind: KIND_TREE, x, y, hits: 0, alive: true, variant: Math.floor(random() * 3), sway: random() * Math.PI * 2, hitsLeft: 3, pine: true });
  }
  // The rocky outcrop: five rich stone nodes in the grove that give an extra
  // stone per mine, so the grove is worth the walk.
  const outcrop = { x: 2380, y: 1560 };
  for (let i = 0; i < 5; i += 1) {
    const angle = (i / 5) * Math.PI * 2 + random() * 0.5;
    const radius = 30 + random() * 70;
    resources.push({ id: id++, kind: KIND_ROCK, x: outcrop.x + Math.cos(angle) * radius, y: outcrop.y + Math.sin(angle) * radius, hits: 0, alive: true, variant: Math.floor(random() * 3), sway: 0, hitsLeft: 5, rich: true });
  }
  const state = {
    timeOfDay: START_TIME_OF_DAY,
    day: 1,
    elapsed: 0,
    weather: 'clear',
    weatherTimer: 0,
    rainIntensity: 0,
    fog: 0,
    wind: 0.4,
    buildings: [],
    particles: [],
    floats: [],
    ground,
    cols,
    rows,
    pond,
    clearing,
    outcrop,
    resources,
    campfireLit: false,
  };

  function isNight() {
    return state.timeOfDay >= 0.62 || state.timeOfDay < 0.02;
  }
  function isDusk() {
    return state.timeOfDay >= 0.52 && state.timeOfDay < 0.62;
  }
  function daylight() {
    const t = state.timeOfDay;
    if (t < 0.02) return 0.25;
    if (t < 0.06) return 0.25 + ((t - 0.02) / 0.04) * 0.65;
    if (t < 0.52) return 0.9 + Math.sin(t * 40) * 0.02;
    if (t < 0.62) return 0.9 - ((t - 0.52) / 0.1) * 0.75;
    if (t < 0.95) return 0.15;
    return 0.15 + ((t - 0.95) / 0.05) * 0.1;
  }
  function nearestFire(x, y) {
    let best = null;
    let bestDistance = Infinity;
    for (const building of state.buildings) {
      if (building.kind !== 'campfire' || !building.lit) continue;
      const distance = Math.hypot(building.x - x, building.y - y);
      if (distance < bestDistance) { bestDistance = distance; best = building; }
    }
    return best === null ? null : { building: best, distance: bestDistance };
  }
  // The nearest light that scares wolves: a lit campfire or a torch post.
  function nearestLight(x, y) {
    let best = null;
    let bestDistance = Infinity;
    for (const building of state.buildings) {
      if (building.kind === 'campfire' && !building.lit) continue;
      if (building.kind !== 'campfire' && building.kind !== 'torchPost') continue;
      const distance = Math.hypot(building.x - x, building.y - y);
      if (distance < bestDistance) { bestDistance = distance; best = building; }
    }
    return best === null ? null : { building: best, distance: bestDistance };
  }
  // E at a storage chest: with food in your pack, store it all; with an
  // empty pack, take the stored food back. Returns a message, or null
  // when no chest is close enough.
  const CHEST_FOOD_KINDS = ['berry', 'herb', 'meat', 'fish', 'venison'];
  function chestStoredTotal(building) {
    let total = 0;
    for (const kind of CHEST_FOOD_KINDS) total += building.storage[kind] || 0;
    total += building.storage.cookedMeat || 0;
    total += building.storage.cookedFish || 0;
    total += building.storage.cookedVenison || 0;
    return total;
  }
  function interactChest(playerApi) {
    const player = playerApi.player;
    let chest = null;
    for (const building of state.buildings) {
      if (building.kind === 'chest' && Math.hypot(building.x - player.x, building.y - player.y) < 90) { chest = building; break; }
    }
    if (chest === null) return null;
    let carried = 0;
    for (const kind of CHEST_FOOD_KINDS) carried += player.inventory[kind] || 0;
    carried += player.cookedMeat + player.cookedFish + player.cookedVenison;
    if (carried > 0) {
      for (const kind of CHEST_FOOD_KINDS) {
        chest.storage[kind] = (chest.storage[kind] || 0) + (player.inventory[kind] || 0);
        player.inventory[kind] = 0;
      }
      chest.storage.cookedMeat = (chest.storage.cookedMeat || 0) + player.cookedMeat;
      chest.storage.cookedFish = (chest.storage.cookedFish || 0) + player.cookedFish;
      chest.storage.cookedVenison = (chest.storage.cookedVenison || 0) + player.cookedVenison;
      player.cookedMeat = 0;
      player.cookedFish = 0;
      player.cookedVenison = 0;
      player.score += 5;
      return `Stored ${carried} food in the chest.`;
    }
    const stored = chestStoredTotal(chest);
    if (stored > 0) {
      for (const kind of CHEST_FOOD_KINDS) {
        player.inventory[kind] = (player.inventory[kind] || 0) + (chest.storage[kind] || 0);
        chest.storage[kind] = 0;
      }
      player.cookedMeat += chest.storage.cookedMeat || 0;
      player.cookedFish += chest.storage.cookedFish || 0;
      player.cookedVenison += chest.storage.cookedVenison || 0;
      chest.storage.cookedMeat = 0;
      chest.storage.cookedFish = 0;
      chest.storage.cookedVenison = 0;
      return `Took ${stored} food back from the chest.`;
    }
    return 'The chest is empty — bring food to store it.';
  }
  function addFloat(x, y, text, color) {
    state.floats.push({ x, y, text, color, life: 1.1 });
  }
  function burst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({ x, y, vx: (Math.random() - 0.5) * 160, vy: -40 - Math.random() * 120, life: 0.5 + Math.random() * 0.4, color, size: 2 + Math.random() * 3 });
    }
  }
  function updateWeather(dt) {
    state.weatherTimer -= dt;
    if (state.weatherTimer <= 0) {
      const roll = random();
      // From night 3 a blizzard can roll in at night: heavy snow, howling
      // wind gusts, and cold that bites harder than rain.
      if (state.day >= 3 && (state.timeOfDay >= 0.62 || state.timeOfDay < 0.02) && roll < 0.22) {
        state.weather = 'blizzard';
        state.rainIntensity = 0;
        state.fog = 0.5;
        state.weatherTimer = 30 + random() * 25;
        state.wind = 1.2 + random() * 0.6;
      } else if (state.day === 1 && state.timeOfDay > 0.5 && state.timeOfDay < 0.7) {
        state.weather = 'rain';
        state.rainIntensity = 0.8;
        state.weatherTimer = 45;
      } else if (roll < 0.3) {
        state.weather = 'rain';
        state.rainIntensity = 0.5 + random() * 0.5;
        state.weatherTimer = 25 + random() * 30;
      } else if (roll < 0.5) {
        state.weather = 'fog';
        state.fog = 0.55;
        state.weatherTimer = 30;
      } else {
        state.weather = 'clear';
        state.rainIntensity = 0;
        state.fog = 0;
        state.weatherTimer = 35 + random() * 40;
      }
      state.wind = 0.2 + random() * 0.9;
    }
    if (state.weather === 'rain') state.rainIntensity = Math.min(1, state.rainIntensity + dt * 0.1);
    else state.rainIntensity = Math.max(0, state.rainIntensity - dt * 0.2);
    if (state.weather === 'blizzard') {
      // Wind gusts: the blizzard howls in waves.
      state.wind = 1.2 + Math.sin(state.elapsed * 0.7) * 0.7;
      state.fog = Math.max(state.fog, 0.45);
    }
    if (state.weather !== 'fog') state.fog = Math.max(0, state.fog - dt * 0.05);
    if (state.weather === 'blizzard') state.fog = Math.max(state.fog, 0.45);
    if (isDusk() && state.weather === 'clear') state.fog = Math.max(state.fog, 0.25);
  }
  function step(dt) {
    const previous = state.timeOfDay;
    state.elapsed += dt;
    state.timeOfDay += dt / DAY_LENGTH_SECONDS;
    if (state.timeOfDay >= 1) {
      state.timeOfDay -= 1;
      state.day += 1;
    }
    const crossedDawn = previous > 0.95 && state.timeOfDay < 0.1;
    updateWeather(dt);
    // Berry bushes regrow a day after they are picked, so food stays
    // renewable — a picked bush sprouts again instead of staying spent.
    for (const resource of state.resources) {
      if (!resource.alive && resource.regrowAt !== undefined && resource.regrowAt !== null && state.elapsed >= resource.regrowAt) {
        resource.alive = true;
        resource.regrowAt = null;
        resource.hits = 0;
        resource.amount = 3;
      }
    }
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floats.length - 1; i >= 0; i -= 1) {
      const f = state.floats[i];
      f.y -= 34 * dt;
      f.life -= dt;
      if (f.life <= 0) state.floats.splice(i, 1);
    }
    for (const building of state.buildings) {
      if (building.kind === 'campfire' && building.lit) {
        building.flicker = 0.75 + Math.random() * 0.5;
        if (state.weather === 'rain' && !building.sheltered) building.fuel = Math.max(0, building.fuel - dt * 0.02);
      }
    }
    return { crossedDawn, isNight: isNight(), daylight: daylight() };
  }
  function addBuilding(kind, x, y) {
    const building = { kind, x, y, lit: kind === 'campfire' || kind === 'torchPost', fuel: 100, flicker: 1, health: kind === 'wall' ? 120 : 100, sheltered: false };
    if (kind === 'chest') building.storage = {};
    if (kind === 'shelter') {
      for (const other of state.buildings) {
        if (other.kind === 'campfire' && Math.hypot(other.x - x, other.y - y) < 220) other.sheltered = true;
      }
    }
    if (kind === 'campfire') {
      for (const other of state.buildings) {
        if (other.kind === 'shelter' && Math.hypot(other.x - x, other.y - y) < 220) building.sheltered = true;
      }
    }
    state.buildings.push(building);
    return building;
  }
  function buildingAt(x, y, radius) {
    for (const building of state.buildings) {
      if (Math.hypot(building.x - x, building.y - y) < radius) return building;
    }
    return null;
  }
  function resourceAt(x, y, range) {
    let best = null;
    let bestDistance = Infinity;
    for (const resource of state.resources) {
      if (!resource.alive) continue;
      const distance = Math.hypot(resource.x - x, resource.y - y);
      if (distance < range && distance < bestDistance) { bestDistance = distance; best = resource; }
    }
    return best === null ? null : { resource: best, distance: bestDistance };
  }
  return {
    state, isNight, isDusk, daylight, nearestFire, nearestLight, interactChest, chestStoredTotal, addFloat, burst, step,
    addBuilding, buildingAt, resourceAt,
    campfireLightRadius: CAMPFIRE_LIGHT_RADIUS,
  };
}
