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
  p.inventory.fish = 3;
  p.inventory.pelt = 1;
  p.cookedMeat = 2;
  p.cookedFish = 1;
  p.bandages = 1;
  p.hasAxe = true;
  p.hasTorch = true;
  p.hasRod = true;
  p.hasSpear = true;
  p.hasCloak = true;
  p.woodGathered = 12;
  p.fishCaught = 1;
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
    game.world.addBuilding('workbench', cx + 150, cy + 120);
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
    // Night 2: the alpha wolf hunts, torch lit, cloak on, spear in hand.
    world.state.day = 2;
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
    const alpha = game.boss.spawnAlpha(2, game.player.x, game.player.y);
    if (alpha) { alpha.x = game.player.x + 260; alpha.y = game.player.y - 140; alpha.state = 'hunt'; }
    const wolf1 = game.creatures.spawn('wolf', game.player.x + 200, game.player.y - 120);
    wolf1.state = 'hunt';
    const wolf2 = game.creatures.spawn('wolf', game.player.x - 190, game.player.y + 130);
    wolf2.state = 'hunt';
    game.addMessage('Night 2 — the ALPHA WOLF hunts! It does not fear fire.');
    game.addMessage('Hunger is low — eat before it hits zero.');
  } else if (name === 'craft') {
    world.state.timeOfDay = 0.15;
    world.state.weather = 'clear';
    giveStockedInventory(game);
    game.player.inventory.wood = 8;
    game.player.inventory.stone = 6;
    game.player.hasSpear = false;
    // Stand beside a living tree with the workbench close by, crafting menu
    // open on the new advanced recipes.
    let tree = null;
    for (const resource of world.state.resources) {
      if (resource.alive && resource.kind === 'tree') { tree = resource; break; }
    }
    if (tree) {
      game.player.x = tree.x - 60;
      game.player.y = tree.y + 10;
      game.player.facing = 1;
      game.player.swingTimer = 0.22;
      game.world.addBuilding('workbench', tree.x + 130, tree.y + 60);
    } else {
      placePlayerNearFire(game);
    }
    game.crafting.state.open = true;
    game.crafting.state.tab = 'craft';
    game.completeQuest('workbench', 'Build a workbench');
    game.completeQuest('fish', 'Catch your first fish');
    game.addMessage('Workbench built — rod, spear and cloak unlocked.');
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
    // nearest tree, chop it, pick herbs from the nearest patch, craft a torch,
    // then build a workbench, craft a fishing rod, walk to the pond, cast,
    // reel in a fish on the bite, and cook it at a campfire.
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
    walkAndGather('tree', 4);
    walkAndGather('herb', 3);
    const crafted = game.crafting.craft('torch');
    // Workbench, then the fishing rod, then the pond.
    game.world.addBuilding('workbench', game.player.x + 90, game.player.y + 40);
    const rodCrafted = game.crafting.craft('fishingRod');
    const pond = world.state.pond;
    for (let i = 0; i < 900; i += 1) {
      if (game.fishing.atPondEdge(game.player.x, game.player.y)) break;
      const dx = pond.x - game.player.x;
      const dy = pond.y - game.player.y;
      const distance = Math.hypot(dx, dy);
      game.player.x += (dx / distance) * 3.9;
      game.player.y += (dy / distance) * 3.9;
      world.step(1 / 60);
    }
    let caught = false;
    if (rodCrafted) {
      game.fishing.startFishing();
      for (let i = 0; i < 600; i += 1) {
        game.fishing.step(1 / 60);
        world.step(1 / 60);
        if (game.fishing.state.bite) { game.fishing.reelIn(); caught = game.player.inventory.fish >= 1; break; }
      }
    }
    // Cook the catch at a campfire by the pond.
    if (caught) {
      game.world.addBuilding('campfire', game.player.x + 60, game.player.y + 30);
      game.crafting.craft('cookedFish');
    }
    placePlayerNearFire(game);
    game.addMessage(crafted && rodCrafted && caught ? 'Demo: torch, rod, a fish caught and cooked.' : 'Demo: gathered wood and herbs, crafted a torch.');
  } else {
    // Cover: daytime at the pond's edge in the pine grove — the player is
    // fishing (bobber in the water, bite on), cloak on and spear in hand,
    // with the camp, workbench and walls behind and a wolf at the treeline.
    world.state.timeOfDay = 0.22;
    world.state.weather = 'clear';
    world.state.rainIntensity = 0;
    giveStockedInventory(game);
    const pond = world.state.pond;
    game.world.addBuilding('campfire', 1380, 1040).lit = true;
    game.world.state.campfireLit = true;
    game.world.addBuilding('shelter', 1300, 1160);
    game.world.addBuilding('workbench', 1480, 1080);
    game.world.addBuilding('wall', 1340, 1120);
    game.world.addBuilding('spikes', 1620, 940);
    game.player.x = pond.x - 190;
    game.player.y = pond.y - 40;
    game.player.facing = 1;
    game.player.hasRod = true;
    game.player.hasSpear = true;
    game.player.hasCloak = true;
    game.fishing.startFishing();
    game.fishing.state.bite = true;
    game.fishing.state.biteTimer = 1.5;
    const wolf = game.creatures.spawn('wolf', game.player.x + 330, game.player.y - 190);
    wolf.state = 'hunt';
    const boar = game.creatures.spawn('boar', game.player.x - 340, game.player.y + 130);
    boar.state = 'wander';
    game.completeQuest('wood5', 'Gather 5 wood');
    game.completeQuest('fire', 'Light your first campfire');
    game.completeQuest('workbench', 'Build a workbench');
    game.completeQuest('fish', 'Catch your first fish');
    game.addMessage('Day 1 — fishing at the pond. BITE! Press E to reel it in.');
  }
  helpers.updateCamera();
  game.camera.x = Math.max(0, Math.min(WORLD_WIDTH - 1280, game.player.x - 640));
  game.camera.y = Math.max(0, Math.min(WORLD_HEIGHT - 800, game.player.y - 400));
}
