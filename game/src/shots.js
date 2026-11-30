// Deterministic screenshot scenes. Each one sets up a fixed scene through the
// game's own functions (real inventory, real buildings, real creatures, real
// clock), so the frame is what the live game really looks like — the same seed
// always gives the same frame. The live loop is not started in shot mode; the
// staged state is rendered as-is.
import { WORLD_WIDTH, WORLD_HEIGHT } from './config.js';

function giveStockedInventory(game) {
  const p = game.player;
  p.inventory.wood = 24;
  p.inventory.stone = 12;
  p.inventory.berry = 8;
  p.inventory.herb = 6;
  p.inventory.meat = 2;
  p.cookedMeat = 2;
  p.bandages = 1;
  p.hasAxe = true;
  p.hasTorch = true;
  p.woodGathered = 12;
}

function buildCamp(game, withShelter, withWalls) {
  const cx = game.world.state.clearing.x;
  const cy = game.world.state.clearing.y;
  const fire = game.world.addBuilding('campfire', cx, cy - 60);
  fire.lit = true;
  game.world.state.campfireLit = true;
  if (withShelter) game.world.addBuilding('shelter', cx - 150, cy + 40);
  if (withWalls) {
    game.world.addBuilding('wall', cx - 190, cy - 120);
    game.world.addBuilding('wall', cx - 190, cy - 60);
    game.world.addBuilding('spikes', cx + 190, cy - 100);
    game.world.addBuilding('wall', cx + 190, cy - 40);
  }
  return fire;
}

function placePlayerNearFire(game) {
  const cx = game.world.state.clearing.x;
  const cy = game.world.state.clearing.y;
  game.player.x = cx + 60;
  game.player.y = cy + 10;
  game.player.facing = -1;
}

/** Set `game` to the named scene and leave it ready to render. */
export function stageShot(name, game, helpers) {
  const world = game.world;
  if (name === 'night') {
    world.state.timeOfDay = 0.75;
    world.state.weather = 'clear';
    world.state.rainIntensity = 0;
    world.state.fog = 0;
    giveStockedInventory(game);
    game.player.hunger = 28;
    game.player.health = 62;
    game.player.torchLit = true;
    buildCamp(game, true, false);
    placePlayerNearFire(game);
    const wolf1 = game.creatures.spawn('wolf', game.player.x + 200, game.player.y - 120);
    wolf1.state = 'hunt';
    const wolf2 = game.creatures.spawn('wolf', game.player.x - 190, game.player.y + 130);
    wolf2.state = 'hunt';
    game.addMessage('Howls in the dark — wolves are hunting!');
    game.addMessage('Hunger is low — eat before it hits zero.');
  } else if (name === 'craft') {
    world.state.timeOfDay = 0.15;
    world.state.weather = 'clear';
    giveStockedInventory(game);
    game.player.inventory.wood = 8;
    game.player.inventory.stone = 6;
    // Stand beside a living tree and raise the axe mid-swing.
    let tree = null;
    for (const resource of world.state.resources) {
      if (resource.alive && resource.kind === 'tree') { tree = resource; break; }
    }
    if (tree) {
      game.player.x = tree.x - 60;
      game.player.y = tree.y + 10;
      game.player.facing = 1;
      game.player.swingTimer = 0.22;
    } else {
      placePlayerNearFire(game);
    }
    game.crafting.state.open = true;
    game.crafting.state.tab = 'craft';
    game.addMessage('Chop the pine — 3 chops fells it.');
  } else if (name === 'storm') {
    world.state.timeOfDay = 0.58;
    world.state.weather = 'rain';
    world.state.rainIntensity = 0.9;
    world.state.fog = 0.3;
    giveStockedInventory(game);
    buildCamp(game, true, true);
    placePlayerNearFire(game);
    const boar = game.creatures.spawn('boar', game.player.x + 320, game.player.y - 60);
    boar.state = 'charge';
    const wolf = game.creatures.spawn('wolf', game.player.x - 380, game.player.y - 180);
    wolf.state = 'hunt';
    game.player.warmth = 54;
    game.addMessage('Rain at dusk — the fire is your only warmth.');
    game.addMessage('A boar charges the walls!');
  } else if (name === 'demo') {
    // A short scripted play-through using the real step function: walk to the
    // nearest tree, chop it, pick herbs from the nearest patch, then craft a
    // torch. Used to prove the mechanics work end to end in a real browser.
    world.state.timeOfDay = 0.12;
    const audioStub = { chop() {}, pickup() {} };
    function nearestOfKind(kind) {
      let best = null;
      let bestDistance = Infinity;
      for (const resource of world.state.resources) {
        if (!resource.alive || resource.kind !== kind) continue;
        const distance = Math.hypot(resource.x - game.player.x, resource.y - game.player.y);
        if (distance < bestDistance) { bestDistance = distance; best = resource; }
      }
      return best === null ? null : { resource: best, distance: bestDistance };
    }
    function walkAndGather(kind, want) {
      for (let i = 0; i < 600; i += 1) {
        const have = kind === 'tree' ? game.player.inventory.wood : game.player.inventory.herb;
        if (have >= want) return;
        const target = nearestOfKind(kind);
        if (target === null) return;
        const dx = target.resource.x - game.player.x;
        const dy = target.resource.y - game.player.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 70) {
          game.player.x += (dx / distance) * 3.9;
          game.player.y += (dy / distance) * 3.9;
        } else {
          // The live loop decays this in player step; the demo decays it here.
          game.player.gatherCooldown = 0;
          game.playerApi.gatherNearest(world, audioStub);
        }
        world.step(1 / 60);
      }
    }
    walkAndGather('tree', 2);
    walkAndGather('herb', 1);
    const crafted = game.crafting.craft('torch');
    placePlayerNearFire(game);
    game.addMessage(crafted ? 'Demo: gathered wood and herbs, crafted a torch.' : 'Demo: gathered wood and herbs.');
  } else {
    // Cover: daytime, lit campfire, shelter and walls, stocked inventory,
    // a wolf at the treeline and a boar grazing nearby.
    world.state.timeOfDay = 0.22;
    world.state.weather = 'clear';
    world.state.rainIntensity = 0;
    giveStockedInventory(game);
    buildCamp(game, true, true);
    placePlayerNearFire(game);
    const wolf = game.creatures.spawn('wolf', game.player.x + 330, game.player.y - 190);
    wolf.state = 'hunt';
    const boar = game.creatures.spawn('boar', game.player.x - 340, game.player.y + 130);
    boar.state = 'wander';
    game.completeQuest('wood5', 'Gather 5 wood');
    game.completeQuest('fire', 'Light your first campfire');
    game.addMessage('Day 1 — the vale is calm. Gather, build, and be ready for night.');
  }
  helpers.updateCamera();
  game.camera.x = Math.max(0, Math.min(WORLD_WIDTH - 1280, game.player.x - 640));
  game.camera.y = Math.max(0, Math.min(WORLD_HEIGHT - 800, game.player.y - 400));
}
