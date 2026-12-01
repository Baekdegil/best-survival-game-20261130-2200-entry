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
  p.inventory.venison = 1;
  p.inventory.hide = 1;
  p.inventory.seedBerry = 4;
  p.inventory.seedHerb = 2;
  p.cookedMeat = 2;
  p.cookedFish = 1;
  p.cookedVenison = 1;
  p.bandages = 1;
  p.hasAxe = true;
  p.hasTorch = true;
  p.hasRod = true;
  p.hasSpear = true;
  p.hasCloak = true;
  p.hasHoe = true;
  p.hasBow = true;
  p.arrows = 5;
  p.arrowsFletched = 3;
  p.hasWaterskin = true;
  p.waterskinWater = 2;
  p.thirst = 82;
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
    // Night 3: a blizzard howls in, a bear prowls, torch posts burn —
    // the alpha's night is over, the bear's has begun.
    world.state.day = 3;
    world.state.timeOfDay = 0.75;
    world.state.weather = 'blizzard';
    world.state.rainIntensity = 0;
    world.state.fog = 0.5;
    world.state.wind = 1.4;
    world.state.weatherTimer = 60;
    giveStockedInventory(game);
    game.player.hunger = 28;
    game.player.health = 62;
    game.player.warmth = 48;
    game.player.thirst = 55;
    game.player.torchLit = true;
    buildCamp(game, true, false);
    game.world.addBuilding('torchPost', game.world.state.clearing.x - 190, game.world.state.clearing.y - 130);
    game.world.addBuilding('torchPost', game.world.state.clearing.x + 200, game.world.state.clearing.y - 110);
    game.world.addBuilding('chest', game.world.state.clearing.x + 150, game.world.state.clearing.y + 120);
    placePlayerNearFire(game);
    // The Soot Hound stands by the fire with its survivor on night 3.
    game.player.hasCollar = true;
    game.player.inventory.meat = 4;
    game.creatures.spawn('wolf', game.player.x + 90, game.player.y + 60);
    game.companion.interact();
    const hound = game.companion.state.hound;
    if (hound) {
      hound.x = game.player.x - 70;
      hound.y = game.player.y + 60;
      hound.state = 'follow';
      hound.facing = -1;
      game.world.state.floats.length = 0;
    }
    const bear = game.creatures.spawnBear(3, game.player.x, game.player.y);
    if (bear) { bear.x = game.player.x + 280; bear.y = game.player.y - 150; bear.state = 'hunt'; }
    const wolf1 = game.creatures.spawn('wolf', game.player.x + 200, game.player.y - 120);
    wolf1.state = 'hunt';
    const wolf2 = game.creatures.spawn('wolf', game.player.x - 190, game.player.y + 130);
    wolf2.state = 'hunt';
    game.addMessage('Night 3 — a blizzard howls in. A BEAR prowls the dark!');
    game.addMessage('Torch posts hold the wolves back — the bear does not care.');
    game.addMessage('Your hound growls at the dark — it fights beside you tonight.');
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
    game.addMessage('Workbench built — rod, spear, cloak and hound collar unlocked.');
  } else if (name === 'storm') {
    world.state.timeOfDay = 0.66;
    world.state.weather = 'blizzard';
    world.state.rainIntensity = 0;
    world.state.fog = 0.5;
    world.state.wind = 1.6;
    world.state.weatherTimer = 60;
    giveStockedInventory(game);
    buildCamp(game, true, true);
    game.world.addBuilding('torchPost', game.world.state.clearing.x + 210, game.world.state.clearing.y + 60);
    placePlayerNearFire(game);
    const boar = game.creatures.spawn('boar', game.player.x + 20, game.player.y - 190);
    boar.state = 'charge';
    const wolf = game.creatures.spawn('wolf', game.player.x + 160, game.player.y + 180);
    wolf.state = 'hunt';
    const bear = game.creatures.spawnBear(3, game.player.x, game.player.y);
    if (bear) { bear.x = 1200; bear.y = 1130; bear.state = 'hunt'; }
    game.player.warmth = 40;
    game.player.thirst = 60;
    game.addMessage('Blizzard at night — the fire is your only warmth.');
    game.addMessage('A boar charges the walls through the snow!');
  } else if (name === 'demo') {
    // A short scripted play-through using the real step function: walk to the
    // nearest tree, chop it, pick herbs from the nearest patch, craft a torch,
    // then build a workbench, craft a fishing rod, walk to the pond, cast,
    // reel in a fish on the bite, and cook it at a campfire.
    world.state.timeOfDay = 0.12;
    const audioStub = { chop() {}, pickup() {}, bowShoot() {}, hit() {} };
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
      for (let i = 0; i < 900; i += 1) {
        const have = kind === 'tree' ? game.player.inventory.wood : kind === 'rock' ? game.player.inventory.stone : game.player.inventory.herb;
        if (have >= want) return;
        const target = nearestOfKind(kind);
        if (target === null) return;
        const dx = target.resource.x - game.player.x;
        const dy = target.resource.y - game.player.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 30) {
          game.player.x += (dx / distance) * 3.9;
          game.player.y += (dy / distance) * 3.9;
        } else {
          // The live loop decays this in player step; the demo decays it here.
          game.player.gatherCooldown = 0;
          const gathered = game.playerApi.gatherNearest(world, audioStub);
          // If a different resource was nearer, step right onto the target
          // so the next gather takes the kind we came for.
          if (gathered !== null && gathered.kind !== kind) {
            game.player.x += (dx / Math.max(1, distance)) * 10;
            game.player.y += (dy / Math.max(1, distance)) * 10;
          }
        }
        world.step(1 / 60);
      }
    }
    walkAndGather('tree', 5);
    walkAndGather('herb', 5);
    const crafted = game.crafting.craft('torch');
    // Workbench, then the fishing rod and a waterskin, then the pond.
    game.world.addBuilding('workbench', game.player.x + 90, game.player.y + 40);
    const rodCrafted = game.crafting.craft('fishingRod');
    const skinCrafted = game.crafting.craft('waterskin');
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
    // Fill the waterskin and drink at the pond — a v3 system, live.
    let drank = false;
    if (skinCrafted) {
      const drinkResult = game.water.interactAtPond();
      drank = drinkResult !== null;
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
    // The bow: top up wood and herbs, build a workbench by the pond, craft
    // the bow and a bundle of arrows, then hunt the nearest stag — two
    // arrows bring one down, and it flees too fast to catch on foot.
    let stagHunted = false;
    walkAndGather('tree', 8);
    walkAndGather('herb', 6);
    walkAndGather('rock', 4);
    game.world.addBuilding('workbench', game.player.x - 60, game.player.y + 30);
    const bowCrafted = game.crafting.craft('bow');
    const arrowsCrafted = game.crafting.craft('arrows');
    if (bowCrafted && arrowsCrafted) {
      const demoEvents = {
        crowCaw() {},
        spikeHit() {},
        creatureDown(creature) {
          if (creature.kind === 'stag') {
            game.player.stagSlain += 1;
            game.player.score += 50;
            game.playerApi.addItem('venison', 3);
            game.playerApi.addItem('hide', 1);
          }
        },
        creatureAttack() {},
      };
      // Aim where the stag will be when the arrow arrives: sample its
      // velocity over a fifth of a second and lead by the flight time.
      function leadAim(stag) {
        const x0 = stag.x;
        const y0 = stag.y;
        for (let k = 0; k < 12; k += 1) {
          game.creatures.step(1 / 60, game.player, world, demoEvents);
          world.step(1 / 60);
        }
        const vx = (stag.x - x0) / 0.2;
        const vy = (stag.y - y0) / 0.2;
        const distance = Math.hypot(stag.x - game.player.x, stag.y - game.player.y);
        const flight = distance / 900;
        return { x: stag.x + vx * flight, y: stag.y + vy * flight };
      }
      for (let i = 0; i < 1200 && !stagHunted; i += 1) {
        const stag = game.creatures.creatures.find((c) => c.kind === 'stag' && c.alive);
        if (!stag) break;
        const dx = stag.x - game.player.x;
        const dy = stag.y - game.player.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 400) {
          game.player.x += (dx / distance) * 3.9;
          game.player.y += (dy / distance) * 3.9;
          game.creatures.step(1 / 60, game.player, world, demoEvents);
          world.step(1 / 60);
        } else {
          const aim = leadAim(stag);
          game.archery.shoot(aim.x, aim.y);
          for (let j = 0; j < 60; j += 1) {
            game.archery.step(1 / 60, demoEvents);
            game.creatures.step(1 / 60, game.player, world, demoEvents);
            world.step(1 / 60);
            if (game.player.stagSlain >= 1) break;
          }
          if (game.player.stagSlain >= 1) stagHunted = true;
          else if (game.player.arrows <= 0) break;
        }
      }
    }
    placePlayerNearFire(game);
    game.addMessage(crafted && rodCrafted && caught && stagHunted ? 'Demo: torch, rod, waterskin filled at the pond, a fish caught and cooked, bow crafted, stag hunted.' : 'Demo: gathered wood and herbs, crafted a torch.');
  } else {
    // Cover: daytime at the pond's edge in the pine grove — the player has
    // the hunting bow drawn on a great stag grazing across the pond, an
    // arrow already in flight, with the camp, workbench, farm plots and
    // the rest of the vale's life behind.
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
    // No spear in the cover — the hunting bow is the weapon in hand.
    game.player.hasSpear = false;
    game.player.hasCloak = true;
    game.player.hasBow = true;
    game.player.arrows = 5;
    // The Soot Hound: collar crafted, a wild wolf tamed with 2 meat — it
    // stands beside the survivor, facing the hunting wolf across the pond.
    game.player.hasCollar = true;
    game.player.inventory.meat = 4;
    game.creatures.spawn('wolf', game.player.x + 90, game.player.y + 60);
    game.companion.interact();
    const hound = game.companion.state.hound;
    if (hound) {
      // On dry grass beside the survivor, facing the hunting wolf — and
      // the tame float text cleared so it never covers the HOUND label.
      hound.x = game.player.x - 60;
      hound.y = game.player.y + 80;
      hound.state = 'fight';
      hound.facing = 1;
      game.world.state.floats.length = 0;
    }
    // A tilled farm beside the camp: one crop grown and ready, one
    // sprouting, one plot freshly tilled.
    game.farming.stagePlot(1700, 1420, 'seedBerry', 160);
    game.farming.stagePlot(1764, 1420, 'seedHerb', 90);
    game.farming.stagePlot(1700, 1484, null, 0);
    // The stag grazes in clear ground south of the pond, an arrow already
    // on its way across the water — kept left of the quest panel.
    const stag = game.creatures.spawn('stag', 2100, 1500);
    stag.state = 'wander';
    const arrowDx = stag.x - game.player.x;
    const arrowDy = stag.y - game.player.y;
    const arrowDistance = Math.hypot(arrowDx, arrowDy);
    game.archery.state.arrows.push({
      x: game.player.x + (arrowDx / arrowDistance) * 240,
      y: game.player.y + (arrowDy / arrowDistance) * 240,
      vx: (arrowDx / arrowDistance) * 900,
      vy: (arrowDy / arrowDistance) * 900,
      travelled: 240,
      maxRange: 560,
    });
    const deer2 = game.creatures.spawn('deer', 1560, 1480);
    deer2.state = 'wander';
    const wolf = game.creatures.spawn('wolf', game.player.x + 330, game.player.y - 190);
    wolf.state = 'hunt';
    const boar = game.creatures.spawn('boar', game.player.x - 340, game.player.y + 130);
    boar.state = 'wander';
    game.completeQuest('wood5', 'Gather 5 wood');
    game.completeQuest('fire', 'Light your first campfire');
    game.completeQuest('workbench', 'Build a workbench');
    game.completeQuest('fish', 'Catch your first fish');
    game.completeQuest('bow', 'Craft a hunting bow');
    game.completeQuest('arrows', 'Fletch a bundle of arrows');
    game.addMessage('Day 1 — a great stag grazes across the pond. Loose an arrow!');
    game.addMessage('A tamed hound fights beside you — collar, meat, and a wolf made a friend.');
  }
  helpers.updateCamera();
  game.camera.x = Math.max(0, Math.min(WORLD_WIDTH - 1280, game.player.x - 640));
  game.camera.y = Math.max(0, Math.min(WORLD_HEIGHT - 800, game.player.y - 400));
}
